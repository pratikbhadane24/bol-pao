import { getPack } from "@/content";
import type { LangCode } from "@/content/types";
import { ok } from "@/lib/api-response";
import { log } from "@/lib/log";
import { handle, parseJson } from "@/server/http";
import { routeChat } from "@/server/sarvam/router";
import { CoachBody } from "@/server/schemas";

const MAX_WORDS = 15;
const BLOCKED = /disorder|diagnos/i;
const LANGUAGE_NAMES: Readonly<Record<LangCode, string>> = {
  "en-IN": "simple Indian English",
  "hi-IN": "simple Hindi, in Devanagari script",
};

function isSafeTip(text: string): boolean {
  return text.length > 0 && !BLOCKED.test(text) && text.split(/\s+/).length <= MAX_WORDS;
}

export const POST = handle(async (req: Request) => {
  const { itemTarget, heard, sound, lang } = await parseJson(req, CoachBody);
  const fallback = getPack(lang).soundTips[sound] ?? getPack(lang).lines.tryAgain;
  try {
    const tip = await routeChat("coach_tip", [
      {
        role: "system",
        content:
          "You are a warm speech therapist for a small child. Reply with ONE playful tip of at most 12 words " +
          `in ${LANGUAGE_NAMES[lang]}. Never use the words disorder or diagnosis. No quotes, no emojis.`,
      },
      { role: "user", content: `Target word: "${itemTarget}". Child said: "${heard}". Practise sound: "${sound}".` },
    ]);
    const clean = tip.replace(/^["']|["']$/g, "").trim();
    return ok({ tip: isSafeTip(clean) ? clean : fallback });
  } catch (err) {
    log.warn("coach tip fallback", { message: err instanceof Error ? err.message : String(err) });
    return ok({ tip: fallback });
  }
});
