import type { LanguagePack, PracticeItem } from "@/content/types";
import { containsPhrase, editDistance, tokens } from "./text";

export type Outcome = "correct" | "substituted" | "missing" | "unclear";

export interface AttemptResult {
  readonly outcome: Outcome;
  readonly sound: string | null;
  readonly heard: string;
}

// Latin spellings → sound labels used in language packs.
const LATIN_SPELLINGS: Readonly<Record<string, string>> = {
  c: "k", k: "k", ck: "k", q: "k", g: "g", f: "f", ph: "f", s: "s", sh: "sh", r: "r", l: "l",
  t: "t", d: "d", b: "b", p: "p", w: "w", m: "m", n: "n", y: "y", h: "h", ch: "ch", j: "j",
  v: "v", th: "th", z: "z",
};

// Devanagari consonants → the same sound labels. Aspirated letters share the plain sound's label.
const DEVANAGARI: Readonly<Record<string, string>> = {
  क: "k", ख: "k", ग: "g", घ: "g", च: "ch", छ: "ch", ज: "j", झ: "j", ट: "t", ठ: "t", ड: "d", ढ: "d",
  त: "t", थ: "t", द: "d", ध: "d", ण: "n", न: "n", प: "p", फ: "p", ब: "b", भ: "b", म: "m", य: "y",
  र: "r", ल: "l", व: "v", श: "sh", ष: "sh", स: "s", ह: "h",
};
const NUKTA = "\u093C";
// Letters whose sound changes with a nukta: ज़ z, फ़ f, ड़/ढ़ r, क़ k, ग़ g.
const DEVANAGARI_NUKTA: Readonly<Record<string, string>> = { ज: "z", फ: "f", ड: "r", ढ: "r", क: "k", ग: "g", ख: "k" };

const DIGRAPHS: ReadonlySet<string> = new Set(["sh", "ch", "th", "ph", "ck"]);

/** Speech recognisers often drop the nukta dot (गाडी for गाड़ी); a correct answer must still count. */
function withoutNukta(text: string): string {
  return text.normalize("NFC").replace(/\u093C/g, "");
}

/** Spelling-insensitive key: c/ck/q→k, ph→f, doubled letters collapsed, nukta ignored. */
function phoneticKey(word: string): string {
  return withoutNukta(word)
    .replace(/ck/g, "k")
    .replace(/ph/g, "f")
    .replace(/q/g, "k")
    .replace(/c(?!h)/g, "k")
    .replace(/(.)\1+/g, "$1");
}

function sameWord(target: string, heard: string): boolean {
  const t = phoneticKey(target);
  const h = phoneticKey(heard);
  return t === h || (!t.endsWith("s") && h.replace(/e?s$/, "") === t);
}

function soundsAlike(heardTokens: readonly string[], targetTokens: readonly string[]): boolean {
  const n = targetTokens.length;
  for (let i = 0; i + n <= heardTokens.length; i++) {
    if (targetTokens.every((t, j) => sameWord(t, heardTokens[i + j]))) return true;
  }
  return false;
}

function closestWindow(heardTokens: string[], targetTokens: string[]): string[] {
  const size = targetTokens.length;
  const target = targetTokens.join(" ");
  let best: string[] = heardTokens.slice(0, size);
  for (let i = 0; i + size <= heardTokens.length; i++) {
    const win = heardTokens.slice(i, i + size);
    if (editDistance(win.join(" "), target) < editDistance(best.join(" "), target)) best = win;
  }
  return best;
}

function differingSegments(target: string, heard: string): { targetSeg: string; heardSeg: string } {
  let start = 0;
  while (start < target.length && start < heard.length && target[start] === heard[start]) start++;
  if (start > 0 && DIGRAPHS.has(target.slice(start - 1, start + 1))) start--;
  let end = 0;
  while (
    end < target.length - start &&
    end < heard.length - start &&
    target[target.length - 1 - end] === heard[heard.length - 1 - end]
  ) end++;
  return { targetSeg: target.slice(start, target.length - end), heardSeg: heard.slice(start, heard.length - end) };
}

/** Sound of the first spelling in a segment ("shoe" → sh, "c" → k, "क" → k). */
function leadingSound(segment: string): string | null {
  const first = segment.slice(0, 1);
  if (DEVANAGARI[first]) return segment[1] === NUKTA ? (DEVANAGARI_NUKTA[first] ?? DEVANAGARI[first]) : DEVANAGARI[first];
  return LATIN_SPELLINGS[segment.slice(0, 2)] ?? LATIN_SPELLINGS[first] ?? null;
}

const LATIN_CONSONANT = /[b-df-hj-np-tv-z]/;

function hasConsonant(segment: string): boolean {
  return [...segment].some((ch) => DEVANAGARI[ch] !== undefined || LATIN_CONSONANT.test(ch));
}

interface Diagnosis {
  readonly outcome: Outcome;
  readonly sound: string | null;
}

function diagnose(item: PracticeItem, targetWord: string, heardWord: string, pack: LanguagePack): Diagnosis {
  const { targetSeg, heardSeg } = differingSegments(targetWord, heardWord);
  const targetSound = leadingSound(targetSeg);
  const heardSound = leadingSound(heardSeg);
  const ownSound = targetSound && item.sounds.includes(targetSound) ? targetSound : null;

  // Nothing, or only vowels, where the target has a consonant: the sound was dropped ("at", "एला").
  if (targetSound && !hasConsonant(heardSeg)) return { outcome: "missing", sound: ownSound };
  for (const s of item.sounds) {
    if (targetSound === s && heardSound && (pack.substitutions[s] ?? []).includes(heardSound)) {
      return { outcome: "substituted", sound: s };
    }
  }
  return { outcome: "substituted", sound: ownSound };
}

export function scoreAttempt(item: PracticeItem, transcript: string, pack: LanguagePack): AttemptResult {
  const heard = transcript.trim();
  const heardTokens = tokens(heard);
  if (heardTokens.length === 0) return { outcome: "unclear", sound: null, heard };

  if ([item.target, ...item.synonyms].some((t) => containsPhrase(withoutNukta(heard), withoutNukta(t)))) {
    return { outcome: "correct", sound: null, heard };
  }

  const targetTokens = tokens(item.target);
  if (soundsAlike(heardTokens, targetTokens)) return { outcome: "correct", sound: null, heard };
  const window = closestWindow(heardTokens, targetTokens);
  const target = targetTokens.join(" ");
  const limit = Math.max(2, Math.ceil(target.length / 2));
  if (window.length < targetTokens.length || editDistance(window.join(" "), target) > limit) {
    return { outcome: "unclear", sound: null, heard };
  }

  const idx = targetTokens.findIndex((t, i) => t !== window[i]);
  const { outcome, sound } = diagnose(item, targetTokens[idx], window[idx], pack);
  return { outcome, sound, heard };
}
