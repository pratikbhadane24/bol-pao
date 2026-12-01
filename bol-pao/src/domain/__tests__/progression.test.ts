import { describe, expect, it } from "vitest";
import { flagsFromOnboarding } from "@/domain/flags";
import { matchIntent } from "@/domain/intents";
import { nextLevel, updateStreak } from "@/domain/progression";
import { getPack } from "@/content";

describe("progression", () => {
  it.each([
    ["word", 3, "phrase"],
    ["phrase", 3, "sentence"],
    ["sentence", 3, "sentence"],
    ["word", 2, "word"],
  ] as const)("nextLevel(%s, %i) → %s", (level, streak, expected) => {
    expect(nextLevel(level, streak)).toBe(expected);
  });

  it("streak grows on correct, resets on errors, holds on unclear", () => {
    expect(updateStreak(2, "correct")).toBe(3);
    expect(updateStreak(2, "substituted")).toBe(0);
    expect(updateStreak(2, "missing")).toBe(0);
    expect(updateStreak(2, "unclear")).toBe(2);
  });
});

describe("flagsFromOnboarding", () => {
  it("maps answers to red flags", () => {
    expect(flagsFromOnboarding({ respondsToName: false, lostWords: true, swallowingTrouble: true })).toEqual([
      "no_response_to_name",
      "lost_words",
      "swallowing",
    ]);
    expect(flagsFromOnboarding({ respondsToName: true, lostWords: false })).toEqual([]);
  });
});

describe("matchIntent", () => {
  const en = getPack("en-IN");
  it.each([
    ["please show progress", "show_progress"],
    ["Delete my data", "delete_data"],
    ["haan", "yes"],
    ["Yes.", "yes"],
    ["nahi", "no"],
    ["talk in Hindi", "switch_language"],
    ["say again", "repeat"],
    ["let's play the game", "play"],
    ["khelo", "play"],
    ["blorp zzk", null],
    ["", null],
  ])("%j → %s", (text, intent) => {
    expect(matchIntent(text, en)).toBe(intent);
  });

  it.each([
    ["No, it's not okay"],
    ["not okay"],
    ["okay no"],
    ["that's not right"],
    ["no that is not correct"],
    ["nahi, theek nahi hai"],
  ])("negated yes %j is no", (text) => {
    expect(matchIntent(text, en)).toBe("no");
  });

  it("prefers the longest matching phrase", () => {
    expect(matchIntent("no, delete my data", en)).toBe("delete_data");
  });
});

describe("matchIntent in Hindi (real Sarvam transcripts)", () => {
  const hi = getPack("hi-IN");
  it.each([
    ["हां जी", "yes"],
    ["हां", "yes"],
    ["हाँ ना", "yes"],
    ["हां ठीक है ना", "yes"],
    ["ना", "no"],
    ["नहीं ना", "no"],
    ["इंग्लिश में बोलो।", "switch_language"],
    ["खेलो", "play"],
    ["प्रगति दिखाओ", "show_progress"],
    ["नहीं", "no"],
  ])("%s → %s", (text, intent) => {
    expect(matchIntent(text, hi)).toBe(intent);
  });
});
