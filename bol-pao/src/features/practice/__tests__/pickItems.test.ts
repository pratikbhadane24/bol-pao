import { describe, expect, it } from "vitest";
import { getPack } from "@/content";
import { pickItems, screeningMessage } from "@/features/practice/pickItems";

const en = getPack("en-IN");

describe("pickItems", () => {
  it("puts items with weak sounds first and returns exactly 8", () => {
    const items = pickItems(en, ["k"], "word", "child");
    expect(items).toHaveLength(8);
    const firstNonK = items.findIndex((i) => !i.sounds.includes("k"));
    expect(items.slice(0, firstNonK).every((i) => i.sounds.includes("k"))).toBe(true);
    expect(firstNonK).toBeGreaterThan(0);
    expect(items.every((i) => i.level === "word")).toBe(true);
  });

  it("stroke kind only uses stroke items", () => {
    const ids = new Set(en.strokeItems.map((i) => i.id));
    expect(pickItems(en, [], "word", "stroke").every((i) => ids.has(i.id))).toBe(true);
  });

  it("excludes items already used", () => {
    const first = pickItems(en, [], "word", "child", 8, ["w-cat"]);
    expect(first.map((i) => i.id)).not.toContain("w-cat");
  });

  it("is deterministic", () => {
    expect(pickItems(en, ["s"], "phrase", "child")).toEqual(pickItems(en, ["s"], "phrase", "child"));
  });
});

describe("screeningMessage in Hindi", () => {
  it("names the sounds in Devanagari and joins them with और", () => {
    const hi = getPack("hi-IN");
    expect(screeningMessage(hi, "मीरा", { result: "practise", weakSounds: ["k", "t"] })).toBe(
      "मीरा को 'क' और 'त' पर थोड़ी मेहनत चाहिए। रोज़ खेलेंगे।",
    );
  });
});

describe("screeningMessage", () => {
  it.each([
    ["on_track", [], "Aarav is doing well. Your therapist will confirm."],
    ["practise", ["k", "g"], "Aarav needs a little practice with 'k' and 'g'. Let's play daily."],
    ["practise", ["k"], "Aarav needs a little practice with 'k'. Let's play daily."],
    ["specialist", ["k"], "It would help to see a specialist. Let's keep practising too."],
  ] as const)("%s %j", (result, weak, text) => {
    expect(screeningMessage(en, "Aarav", { result, weakSounds: [...weak] })).toBe(text);
  });
});
