import "server-only";
import { z } from "zod";
import type { LangCode } from "@/content/types";
import { SarvamError, sarvamFetch } from "./http";

export const STT_MODEL = "saaras:v4";
export type SttMode = "verbatim" | "transcribe";

const SttResponse = z.object({
  transcript: z.string(),
  language_code: z.string().nullable().optional(),
});

export interface Transcription {
  readonly transcript: string;
  readonly languageCode: string | null;
}

const DEFAULT_AUDIO_MIME = "audio/webm";

/** Sarvam accepts "audio/webm" but rejects the "audio/webm;codecs=opus" that Chrome's MediaRecorder reports. */
function withBareMime(audio: Blob): Blob {
  const bare = audio.type.split(";")[0].trim() || DEFAULT_AUDIO_MIME;
  return bare === audio.type ? audio : new Blob([audio], { type: bare });
}

export async function transcribe(
  audio: Blob,
  opts: { readonly lang: LangCode; readonly mode: SttMode },
): Promise<Transcription> {
  const form = new FormData();
  form.append("file", withBareMime(audio), "audio.webm");
  form.append("model", STT_MODEL);
  form.append("mode", opts.mode);
  form.append("language_code", opts.lang);

  const parsed = SttResponse.safeParse(await sarvamFetch("/speech-to-text", { method: "POST", body: form }));
  if (!parsed.success) {
    throw new SarvamError("server", "Unexpected speech-to-text response");
  }
  return { transcript: parsed.data.transcript, languageCode: parsed.data.language_code ?? null };
}
