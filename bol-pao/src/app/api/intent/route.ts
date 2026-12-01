import { z } from "zod";
import { getPack } from "@/content";
import type { IntentName } from "@/content/types";
import { matchIntent } from "@/domain/intents";
import { ok } from "@/lib/api-response";
import { handle, parseJson } from "@/server/http";
import { routeChat } from "@/server/sarvam/router";
import { IntentBody } from "@/server/schemas";

const INTENTS = ["play", "show_progress", "delete_data", "switch_language", "yes", "no", "repeat"] as const;
const LlmIntent = z.object({ intent: z.enum(INTENTS).nullable() });

async function askLlm(text: string): Promise<IntentName | null> {
  try {
    const raw = await routeChat("parse_intent", [
      {
        role: "system",
        content: `Classify the user's words into one intent: ${INTENTS.join(", ")}, or null. Reply only JSON like {"intent":"yes"}.`,
      },
      { role: "user", content: text },
    ]);
    const parsed = LlmIntent.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.intent : null;
  } catch {
    return null;
  }
}

export const POST = handle(async (req: Request) => {
  const { text, lang } = await parseJson(req, IntentBody);
  const keyword = matchIntent(text, getPack(lang));
  if (keyword || !text.trim()) return ok({ intent: keyword });
  return ok({ intent: await askLlm(text) });
});
