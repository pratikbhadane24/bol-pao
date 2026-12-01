import { ok } from "@/lib/api-response";
import { handle, parseJson } from "@/server/http";
import { synthesize } from "@/server/sarvam/tts";
import { TtsBody } from "@/server/schemas";

const CACHE_LIMIT = 200;
const cache = new Map<string, { audioBase64: string; mime: "audio/mpeg" }>();

function remember(key: string, value: { audioBase64: string; mime: "audio/mpeg" }): void {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

export const POST = handle(async (req: Request) => {
  const { text, lang, pace } = await parseJson(req, TtsBody);
  const key = `${lang}|${pace ?? 1}|${text}`;
  const hit = cache.get(key);
  if (hit) return ok(hit);
  const audio = await synthesize(text, { lang, pace });
  remember(key, audio);
  return ok(audio);
});
