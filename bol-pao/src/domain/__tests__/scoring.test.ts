import { describe, expect, it } from "vitest";
import { getPack } from "@/content";
import type { PracticeItem } from "@/content/types";
import { scoreAttempt } from "@/domain/scoring";

const en = getPack("en-IN");
const item = (target: string): PracticeItem => {
  const found = [...en.screeningItems, ...en.practiceItems, ...en.strokeItems].find((i) => i.target === target);
  if (!found) throw new Error(`no item ${target}`);
  return found;
};

describe("scoreAttempt", () => {
  it.each([
    ["cat", "tat", "substituted", "k"],
    ["cat", "cat.", "correct", null],
    ["cat", "Cat!", "correct", null],
    ["dog", "kutta", "correct", null],
    ["cat", "", "unclear", null],
    ["cat", "   ", "unclear", null],
    ["cat", "television remote", "unclear", null],
    ["cat", "at", "missing", "k"],
    ["ball", "I want ball please", "correct", null],
    ["fish", "pish", "substituted", "f"],
    ["car", "tar", "substituted", "k"],
    ["shoe", "soo", "substituted", "sh"],
    ["big cat", "big tat", "substituted", "k"],
    ["big cat", "big cat", "correct", null],
    ["sun", "son", "correct", null],
    ["cat", "kat", "correct", null],
    ["car", "kar", "correct", null],
    ["cat", "cats", "correct", null],
    ["dog", "dogs", "correct", null],
    ["cat", "a cat", "correct", null],
    ["ship", "sip", "substituted", "sh"],
    ["fish", "fis", "substituted", "sh"],
    ["the car is fast", "the cat is fast", "substituted", null],
  ])("%s heard as %j → %s", (target, heard, outcome, sound) => {
    const result = scoreAttempt(item(target), heard, en);
    expect(result.outcome).toBe(outcome);
    expect(result.sound).toBe(sound);
    expect(result.heard).toBe(heard.trim());
  });
});

describe("scoreAttempt in Hindi (Devanagari transcripts)", () => {
  const hi = getPack("hi-IN");
  const hiItem = (target: string): PracticeItem => {
    const found = [...hi.screeningItems, ...hi.practiceItems, ...hi.strokeItems].find((i) => i.target === target);
    if (!found) throw new Error(`no item ${target}`);
    return found;
  };

  it.each([
    ["कुत्ता", "कुत्ता।", "correct", null],
    // Real Sarvam saaras:v4 verbatim transcripts of child-voice clips:
    ["चाँद", "चांद", "correct", null],
    ["माँ", "मां", "correct", null],
    ["गाड़ी", "गाडी", "correct", null],
    ["घड़ी", "घडी", "correct", null],
    ["केला", "तैला", "substituted", "k"],
    ["गाय", "दाएँ", "unclear", null],
    ["केला", "kela", "correct", null],
    ["केला", "तेला", "substituted", "k"],
    ["गेंद", "देंद", "substituted", "g"],
    ["बिल्ली", "पिल्ली", "substituted", "b"],
    ["केला", "एला", "missing", "k"],
    ["केला", "टेलीविज़न रिमोट", "unclear", null],
  ] as const)("%s heard as %s → %s (%s)", (target, heard, outcome, sound) => {
    const result = scoreAttempt(hiItem(target), heard, hi);
    expect(result.outcome).toBe(outcome);
    expect(result.sound).toBe(sound);
  });

  it("treats the single-character and nukta-sign spellings of ड़ as the same word", () => {
    const precomposed = "गाड़ी";
    expect(scoreAttempt(hiItem("गाड़ी"), precomposed, hi).outcome).toBe("correct");
  });
});
