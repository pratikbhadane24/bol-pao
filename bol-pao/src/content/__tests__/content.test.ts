import { describe, expect, it } from "vitest";
import { ACTIVE_LANGS, fillLine, getPack, otherLang, parseLang } from "@/content";
import type { LanguagePack } from "@/content/types";

const packs: LanguagePack[] = [getPack("en-IN"), getPack("hi-IN")];
const allItems = (p: LanguagePack) => [...p.screeningItems, ...p.practiceItems, ...p.strokeItems];

describe("language packs", () => {
  it("English and Hindi are both live", () => {
    expect(ACTIVE_LANGS).toEqual(["en-IN", "hi-IN"]);
  });

  it("parseLang accepts only live languages and defaults to English", () => {
    expect(parseLang("hi-IN")).toBe("hi-IN");
    expect(parseLang("en-IN")).toBe("en-IN");
    expect(parseLang("ta-IN")).toBe("en-IN");
    expect(parseLang(null)).toBe("en-IN");
  });

  it("otherLang toggles between the two live languages", () => {
    expect(otherLang("en-IN")).toBe("hi-IN");
    expect(otherLang("hi-IN")).toBe("en-IN");
  });

  it("Hindi lines about a person never assume a boy or a girl", () => {
    const gendered = /(ता|ती|रहा|रही) है/;
    for (const line of Object.values(getPack("hi-IN").lines).filter((l) => l.includes("{name}"))) {
      expect(line, line).not.toMatch(gendered);
    }
  });

  it("en-IN screening uses the ten spec cards in order", () => {
    expect(getPack("en-IN").screeningItems.map((i) => i.target)).toEqual([
      "ball", "cat", "dog", "cup", "banana", "car", "fish", "mama", "water", "shoe",
    ]);
  });

  it.each(packs.map((p) => [p.code, p] as const))("%s lines are at most 15 words", (_c, pack) => {
    for (const line of Object.values(pack.lines)) {
      expect(line.trim().split(/\s+/).length, line).toBeLessThanOrEqual(15);
    }
  });

  it.each(packs.map((p) => [p.code, p] as const))("%s never says disorder or diagnosis", (_c, pack) => {
    expect(JSON.stringify(pack)).not.toMatch(/disorder|diagnosis/i);
  });

  it.each(packs.map((p) => [p.code, p] as const))("%s practice items cover all three levels with 8 each", (_c, pack) => {
    for (const level of ["word", "phrase", "sentence"] as const) {
      expect(pack.practiceItems.filter((i) => i.level === level).length).toBeGreaterThanOrEqual(8);
    }
  });

  it.each(packs.map((p) => [p.code, p] as const))("%s stroke items include at least 3 song cues", (_c, pack) => {
    expect(pack.strokeItems.length).toBeGreaterThanOrEqual(10);
    expect(pack.strokeItems.filter((i) => i.cue).length).toBeGreaterThanOrEqual(3);
  });

  it("k can be substituted by t, and dog accepts kutta", () => {
    const pack = getPack("en-IN");
    expect(pack.substitutions.k).toContain("t");
    expect(pack.screeningItems.find((i) => i.target === "dog")?.synonyms).toContain("kutta");
  });

  it.each(packs.map((p) => [p.code, p] as const))("%s images are noto codepoints", (_c, pack) => {
    for (const item of allItems(pack)) {
      expect(item.image, item.id).toMatch(/^[0-9a-f]{4,6}(_[0-9a-f]{4,6})*$/);
    }
  });

  it("item ids are unique across languages, so a family's history never mixes them", () => {
    const [en, hi] = packs.map((p) => new Set(allItems(p).map((i) => i.id)));
    expect([...hi].filter((id) => en.has(id))).toEqual([]);
  });

  it("item ids are unique per pack", () => {
    for (const pack of packs) {
      const ids = allItems(pack).map((i) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("every item sound has a tip", () => {
    for (const pack of packs) {
      for (const item of allItems(pack)) {
        for (const s of item.sounds) expect(pack.soundTips[s], `${pack.code}:${s}`).toBeTruthy();
      }
    }
  });

  it("fillLine replaces placeholders", () => {
    expect(fillLine("Well done, {name}!", { name: "Aarav" })).toBe("Well done, Aarav!");
    expect(fillLine("Hi {x}", {})).toBe("Hi {x}");
  });
});
