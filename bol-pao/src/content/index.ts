import en from "./en-IN.json";
import hi from "./hi-IN.json";
import type { LangCode, LanguagePack } from "./types";

const PACKS: Readonly<Record<LangCode, LanguagePack>> = {
  "en-IN": en as LanguagePack,
  "hi-IN": hi as LanguagePack,
};

export const ALL_LANGS: readonly LangCode[] = Object.keys(PACKS) as LangCode[];
export const ACTIVE_LANGS: readonly LangCode[] = ALL_LANGS.filter((c) => PACKS[c].active);

export function getPack(code: LangCode): LanguagePack {
  return PACKS[code];
}

export function fillLine(line: string, vars: Readonly<Record<string, string>>): string {
  return line.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

const DEFAULT_LANG: LangCode = "en-IN";

/** A live language code from untrusted input (a URL parameter), or English. */
export function parseLang(value: string | null | undefined): LangCode {
  return ACTIVE_LANGS.find((c) => c === value) ?? DEFAULT_LANG;
}

/** The language a family switches to when they ask for "the other one". */
export function otherLang(code: LangCode): LangCode {
  return ACTIVE_LANGS.find((c) => c !== code) ?? code;
}
