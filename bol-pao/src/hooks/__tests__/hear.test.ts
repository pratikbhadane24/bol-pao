import { describe, expect, it, vi } from "vitest";
import { hear } from "@/hooks/hear";

const audio = { kind: "audio" as const, blob: new Blob(["a"]), medianPitchHz: 200 };

describe("hear", () => {
  it("transcribes speech and classifies the intent", async () => {
    const out = await hear({
      listen: async () => audio,
      transcribe: async () => ({ transcript: "haan ji", serviceIssue: false }),
      classify: async (t) => (t === "haan ji" ? "yes" : null),
    });
    expect(out).toEqual({ kind: "heard", transcript: "haan ji", intent: "yes" });
  });

  it("passes through silence and mic denial without calling the server", async () => {
    const transcribe = vi.fn();
    expect(await hear({ listen: async () => ({ kind: "silence" }), transcribe, classify: vi.fn() })).toEqual({ kind: "silence" });
    expect(await hear({ listen: async () => ({ kind: "mic_denied" }), transcribe, classify: vi.fn() })).toEqual({ kind: "denied" });
    expect(transcribe).not.toHaveBeenCalled();
  });

  it("reports a service problem", async () => {
    const out = await hear({ listen: async () => audio, transcribe: async () => ({ transcript: "", serviceIssue: true }), classify: vi.fn() });
    expect(out).toEqual({ kind: "service" });
  });

  it("treats an empty transcript as silence", async () => {
    const classify = vi.fn();
    const out = await hear({ listen: async () => audio, transcribe: async () => ({ transcript: "  ", serviceIssue: false }), classify });
    expect(out).toEqual({ kind: "silence" });
    expect(classify).not.toHaveBeenCalled();
  });
});
