import { describe, expect, it, vi } from "vitest";
import type { VoiceTurn } from "@/audio/listen";
import { getPack } from "@/content";
import type { PracticeItem } from "@/content/types";
import type { AttemptResult } from "@/domain/scoring";
import { MicDeniedError, runItem, type RunItemDeps } from "@/features/practice/runItem";

const en = getPack("en-IN");
const cat = en.practiceItems.find((i) => i.id === "w-cat") as PracticeItem;
const song = en.strokeItems.find((i) => i.cue) as PracticeItem;
const audio = (pitch: number | null = 300): VoiceTurn => ({ kind: "audio", blob: new Blob(["a"]), medianPitchHz: pitch });
const res = (outcome: AttemptResult["outcome"], sound: string | null = null): AttemptResult => ({ outcome, sound, heard: "x" });

function makeDeps(turns: VoiceTurn[], results: Array<AttemptResult | "service">): RunItemDeps & { said: string[] } {
  const said: string[] = [];
  return {
    said,
    speak: vi.fn(async (t: string) => void said.push(t)),
    listen: vi.fn(async (): Promise<VoiceTurn> => turns.shift() ?? { kind: "silence" }),
    submitAttempt: vi.fn(async () => {
      const r = results.shift() ?? res("unclear");
      return r === "service" ? { result: res("unclear"), serviceIssue: true } : { result: r, serviceIssue: false };
    }),
    getTip: vi.fn(async () => "Throat sound, k k!"),
  };
}

type Who = { name: string; kind: "child" | "stroke" };
const child: Who = { name: "Aarav", kind: "child" };
const ctx = (mode: "screening" | "practice" | "stroke", profile: Who = child) => ({ profile, pack: en, mode });

describe("runItem", () => {
  it("praises a correct first try", async () => {
    const deps = makeDeps([audio()], [res("correct")]);
    expect((await runItem(deps, cat, ctx("practice")))?.outcome).toBe("correct");
    expect(deps.said).toEqual(["Aarav, what is this?", "Well done, Aarav!"]);
  });

  it("gives one tip then moves on after two wrong tries", async () => {
    const deps = makeDeps([audio(), audio()], [res("substituted", "k"), res("substituted", "k")]);
    const out = await runItem(deps, cat, ctx("practice"));
    expect(out).toEqual(res("substituted", "k"));
    expect(deps.getTip).toHaveBeenCalledTimes(1);
    expect(deps.said).toContain("Throat sound, k k!");
    expect(deps.said.at(-1)).toBe(en.lines.moveOn);
  });

  it("skips after three silences", async () => {
    const deps = makeDeps([{ kind: "silence" }, { kind: "silence" }, { kind: "silence" }], []);
    expect(await runItem(deps, cat, ctx("practice"))).toBeNull();
    expect(deps.submitAttempt).not.toHaveBeenCalled();
    expect(deps.said).toContain(en.lines.silenceRetry);
  });

  it("gives a first-sound hint after the second silence in stroke mode", async () => {
    const deps = makeDeps([{ kind: "silence" }, { kind: "silence" }, audio(150)], [res("correct")]);
    const stroke = { name: "Ramesh ji", kind: "stroke" as const };
    await runItem(deps, song, ctx("stroke", stroke));
    expect(deps.said[0]).toBe(song.cue);
    expect(deps.said).toContain(`It starts with '${song.sounds[0]}'... ${song.target}.`);
  });

  it("asks the adult to let the child answer and does not score that turn", async () => {
    const deps = makeDeps([audio(150), audio(320)], [res("correct")]);
    await runItem(deps, cat, ctx("practice"));
    expect(deps.said).toContain("Let Aarav try on their own.");
    expect(deps.submitAttempt).toHaveBeenCalledTimes(1);
  });

  it("never corrects during screening", async () => {
    const deps = makeDeps([audio()], [res("substituted", "k")]);
    const out = await runItem(deps, cat, ctx("screening"));
    expect(out?.outcome).toBe("substituted");
    expect(deps.getTip).not.toHaveBeenCalled();
    expect(deps.said.at(-1)).toBe(en.lines.thankYou);
  });

  it("unclear answers are retried without using up an attempt", async () => {
    const deps = makeDeps([audio(), audio(), audio()], [res("unclear"), res("substituted", "k"), res("correct")]);
    expect((await runItem(deps, cat, ctx("practice")))?.outcome).toBe("correct");
    expect(deps.said).toContain(en.lines.tryAgain);
  });

  it("skips after two unclear answers in a row", async () => {
    const deps = makeDeps([audio(), audio(), audio()], [res("unclear"), res("unclear"), res("unclear")]);
    expect(await runItem(deps, cat, ctx("practice"))).toBeNull();
  });

  it("asks to move somewhere quieter and skips after repeated noise", async () => {
    const deps = makeDeps([{ kind: "too_noisy" }, { kind: "too_noisy" }, { kind: "too_noisy" }], []);
    expect(await runItem(deps, cat, ctx("practice"))).toBeNull();
    expect(deps.said.filter((s) => s === en.lines.tooNoisy)).toHaveLength(2);
  });

  it("speaks a service error and skips when speech service fails", async () => {
    const deps = makeDeps([audio()], ["service"]);
    expect(await runItem(deps, cat, ctx("practice"))).toBeNull();
    expect(deps.said).toContain(en.lines.serviceError);
  });

  it("throws MicDeniedError when the microphone is blocked", async () => {
    const deps = makeDeps([{ kind: "mic_denied" }], []);
    await expect(runItem(deps, cat, ctx("practice"))).rejects.toBeInstanceOf(MicDeniedError);
  });

  it("only checks noise on the first listen of an item", async () => {
    const deps = makeDeps([{ kind: "silence" }, audio()], [res("correct")]);
    await runItem(deps, cat, ctx("practice"));
    expect(vi.mocked(deps.listen).mock.calls.map((c) => c[0])).toEqual([{ checkNoise: true }, { checkNoise: false }]);
  });
});
