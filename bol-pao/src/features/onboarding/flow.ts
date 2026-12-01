import type { IntentName, LineKey } from "@/content/types";
import { type RedFlag, flagsFromOnboarding } from "@/domain/flags";
import { normalise, tokens } from "@/domain/text";

export type OnboardStep =
  | "consent" | "nameAge" | "confirm" | "respondsToName" | "lostWords" | "hearing" | "swallowing" | "done" | "declined";
export type OnboardKind = "child" | "stroke";

export interface OnboardState {
  readonly kind: OnboardKind;
  readonly step: OnboardStep;
  readonly name: string | null;
  readonly ageYears: number | null;
  readonly answers: { respondsToName?: boolean; lostWords?: boolean; hearing?: boolean; swallowing?: boolean };
  readonly flags: RedFlag[];
  readonly retries: number;
}

export interface OnboardInput {
  readonly intent: IntentName | null;
  readonly transcript: string;
}

const canonical = <T,>(o: Readonly<Record<string, T>>): Readonly<Record<string, T>> =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [normalise(k), v]));

/** Hindi number words 13–99, in order, so index + 13 is the value. 1–12 and the 60s/70s are listed below. */
const HINDI_13_TO_99 = (
  "तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस " +
  "इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस " +
  "सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ " +
  "पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी " +
  "इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे " +
  "सत्तानवे अट्ठानवे निन्यानवे"
).split(" ");

const NUMBERS: Readonly<Record<string, number>> = canonical({
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Hindi, as Sarvam writes it (Devanagari) and as parents type it (romanised).
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ग्यारह: 11, बारह: 12,
  ...Object.fromEntries(HINDI_13_TO_99.map((w, i) => [w, i + 13])),
  डेढ़: 1.5, ढाई: 2.5,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  dedh: 1.5, dhai: 2.5,
});
const HALF_WORDS = ["half", "साढ़े", "sadhe", "saadhe"].map(normalise);
const STOP = new Set(
  [
    "he", "she", "is", "my", "name", "names", "years", "year", "old", "saal", "son", "daughter", "and", "a", "half",
    "s", "his", "her", "its", "it", "the", "of", "age", "aged", "umm", "um", "uh", "hmm", "baby", "child", "patient", "papa", "father", "mother",
    "मेरा", "मेरी", "मेरे", "बेटा", "बेटे", "बेटी", "बच्चा", "बच्चे", "बच्ची", "लड़का", "लड़की", "का", "की", "के", "नाम", "है", "हैं",
    "वो", "वह", "यह", "उसका", "उसकी", "इसका", "इसकी", "साल", "उम्र", "और", "मरीज़", "मरीज", "पापा", "पिताजी", "माँ", "मम्मी",
    "पति", "पत्नी", "दादा", "दादी", "नाना", "नानी", "जी", "हम्म",
    "mera", "meri", "mere", "beta", "bete", "beti", "bachcha", "bacche", "ka", "ki", "ke", "naam", "hai", "wo", "woh", "yeh",
    "umar", "aur", "ji", "uska", "uski",
  ]
    .map(normalise)
    .concat(Object.keys(NUMBERS), HALF_WORDS),
);

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
const toAsciiDigits = (w: string): string => w.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));

function parseAge(words: readonly string[]): number | null {
  let total = 0;
  let found = false;
  for (const raw of words) {
    const w = toAsciiDigits(raw);
    if (/^\d+(\.\d+)?$/.test(w)) {
      total += Number(w);
      found = true;
    } else if (NUMBERS[w] !== undefined) {
      total += NUMBERS[w];
      found = true;
    }
  }
  if (found && words.some((w) => HALF_WORDS.includes(w))) total += 0.5;
  return found ? total : null;
}

/** The spoken words as written (case and spelling kept), aligned one-to-one with tokens(). */
function originalWords(text: string): string[] {
  return text.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
}

export function parseNameAge(text: string): { name: string | null; ageYears: number | null } {
  const words = tokens(text);
  const originals = originalWords(text);
  const index = words.findIndex((w) => !STOP.has(w) && /^\p{L}[\p{L}\p{M}]+$/u.test(w));
  const raw = index >= 0 ? (originals[index] ?? words[index]) : null;
  const name = raw ? raw[0].toUpperCase() + raw.slice(1) : null;
  return { name, ageYears: parseAge(words) };
}

export function initialState(kind: OnboardKind): OnboardState {
  return { kind, step: "consent", name: null, ageYears: null, answers: {}, flags: [], retries: 0 };
}

const YES_NO_NEXT: Readonly<Partial<Record<OnboardStep, OnboardStep>>> = {
  respondsToName: "lostWords",
  lostWords: "hearing",
  hearing: "done",
  swallowing: "done",
};

function withFlags(state: OnboardState): OnboardState {
  const a = state.answers;
  const flags = flagsFromOnboarding({
    respondsToName: a.respondsToName ?? true,
    lostWords: a.lostWords ?? false,
    hearingConcern: a.hearing ?? false,
    swallowingTrouble: a.swallowing ?? false,
  });
  return { ...state, flags };
}

const go = (state: OnboardState, step: OnboardStep): OnboardState => ({ ...state, step, retries: 0 });
const retry = (state: OnboardState): OnboardState => ({ ...state, retries: state.retries + 1 });

export function advance(state: OnboardState, input: OnboardInput): OnboardState {
  const yes = input.intent === "yes";
  const no = input.intent === "no";
  switch (state.step) {
    case "consent":
      return yes ? go(state, "nameAge") : no ? go(state, "declined") : retry(state);
    case "nameAge": {
      const parsed = parseNameAge(input.transcript);
      return parsed.name ? go({ ...state, ...parsed }, "confirm") : retry(state);
    }
    case "confirm":
      if (no) return go({ ...state, name: null, ageYears: null }, "nameAge");
      return yes ? go(state, state.kind === "child" ? "respondsToName" : "swallowing") : retry(state);
    case "respondsToName":
    case "lostWords":
    case "hearing":
    case "swallowing": {
      if (!yes && !no) return retry(state);
      const next = { ...state, answers: { ...state.answers, [state.step]: yes } };
      return withFlags(go(next, YES_NO_NEXT[state.step] ?? "done"));
    }
    default:
      return state;
  }
}

const PROMPTS: Readonly<Record<OnboardStep, LineKey>> = {
  consent: "askConsent",
  nameAge: "askNameAge",
  confirm: "confirmNameAge",
  respondsToName: "askHearing",
  lostWords: "askLostWords",
  hearing: "askEarInfection",
  swallowing: "askSwallowing",
  done: "onboardDone",
  declined: "consentDeclined",
};

export function promptFor(state: OnboardState): LineKey {
  if (state.step === "nameAge" && state.kind === "stroke") return "askPatientNameAge";
  if (state.step === "confirm" && state.ageYears === null) return "confirmName";
  return PROMPTS[state.step];
}
