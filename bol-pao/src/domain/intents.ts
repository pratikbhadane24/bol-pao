import type { IntentName, LanguagePack } from "@/content/types";
import { containsPhrase, normalise, tokens } from "./text";

export function matchIntent(text: string, pack: LanguagePack): IntentName | null {
  if (!normalise(text)) return null;
  let best: { intent: IntentName; length: number } | null = null;
  for (const [intent, phrases] of Object.entries(pack.intents) as Array<[IntentName, readonly string[]]>) {
    for (const phrase of phrases) {
      if (containsPhrase(text, phrase) && (!best || phrase.length > best.length)) {
        best = { intent, length: phrase.length };
      }
    }
  }
  if (best?.intent === "yes" && isNegated(text, pack)) return "no";
  return best?.intent ?? null;
}

const EXTRA_NEGATORS: readonly string[] = ["don't", "dont", "do not"];
/** Hindi tag-question endings: "हाँ ना" means "yes, right?", not "no". */
const TAG_ENDINGS: readonly string[] = ["ना", "na", "naa"];

function withoutTagEnding(text: string): string {
  const words = tokens(text);
  return words.length > 1 && TAG_ENDINGS.includes(words[words.length - 1]) ? words.slice(0, -1).join(" ") : text;
}

/** A yes-word next to a no-word ("not okay", "okay no") is a no. */
function isNegated(text: string, pack: LanguagePack): boolean {
  const body = withoutTagEnding(text);
  return [...pack.intents.no, ...EXTRA_NEGATORS].some((phrase) => containsPhrase(body, phrase));
}
