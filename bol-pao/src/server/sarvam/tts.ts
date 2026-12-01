import "server-only";
import { z } from "zod";
import type { LangCode } from "@/content/types";
import { SarvamError, sarvamFetch } from "./http";

export type TtsModel = "bulbul:v4-flash" | "bulbul:v3";

const V3_ONLY_LANGS: readonly string[] = ["ml-IN", "od-IN"];

const TTS_SPEAKERS: Readonly<Record<TtsModel, Readonly<Record<string, string>>>> = {
  "bulbul:v4-flash": { "en-IN": "nupur_en_kids", "hi-IN": "ritu_hi_kids", default: "shubh_enhi_ads" },
  "bulbul:v3": { default: "ishita" },
};

const TtsResponse = z.object({ audios: z.array(z.string()).min(1) });

export function pickTtsModel(lang: string): TtsModel {
  return V3_ONLY_LANGS.includes(lang) ? "bulbul:v3" : "bulbul:v4-flash";
}

function speakerFor(model: TtsModel, lang: string): string {
  const table = TTS_SPEAKERS[model];
  return table[lang] ?? table.default;
}

export async function synthesize(
  text: string,
  opts: { readonly lang: LangCode; readonly pace?: number },
): Promise<{ audioBase64: string; mime: "audio/mpeg" }> {
  const model = pickTtsModel(opts.lang);
  const body = {
    text,
    language_code: opts.lang,
    model,
    speaker: speakerFor(model, opts.lang),
    pace: opts.pace ?? 1,
    output_audio_codec: "mp3",
  };
  const raw = await sarvamFetch("/text-to-speech", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const parsed = TtsResponse.safeParse(raw);
  if (!parsed.success) {
    throw new SarvamError("server", "Unexpected text-to-speech response");
  }
  return { audioBase64: parsed.data.audios[0], mime: "audio/mpeg" };
}
