"use client";

import { useCallback } from "react";
import { openBrowserMic } from "@/audio/browserMic";
import { runListen } from "@/audio/listen";
import type { IntentName, LangCode } from "@/content/types";
import { apiPost, apiPostForm } from "@/lib/client-api";
import { type Heard, hear } from "./hear";
import { useSpeak } from "./useSpeak";

/** Speak a line, then listen to the adult and return what they said and meant. */
export function useConversation(lang: LangCode) {
  const { speak, speaking } = useSpeak(lang);

  const ask = useCallback(
    async (line: string): Promise<Heard> => {
      await speak(line);
      return hear({
        listen: () => runListen({ openMic: openBrowserMic, mode: "parent" }),
        transcribe: (blob) =>
          apiPostForm<{ transcript: string; serviceIssue: boolean }>("/api/stt", { lang, mode: "transcribe" }, blob),
        classify: async (text) => (await apiPost<{ intent: IntentName | null }>("/api/intent", { text, lang })).intent,
      });
    },
    [lang, speak],
  );

  const classify = useCallback(
    async (text: string) => (await apiPost<{ intent: IntentName | null }>("/api/intent", { text, lang })).intent,
    [lang],
  );

  return { ask, speak, speaking, classify };
}
