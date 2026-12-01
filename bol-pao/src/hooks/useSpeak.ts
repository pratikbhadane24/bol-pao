"use client";

import { useCallback, useState } from "react";
import type { LangCode } from "@/content/types";
import { browserSpeak, playAudioElement, speakText } from "./speak";

export function useSpeak(lang: LangCode) {
  const [speaking, setSpeaking] = useState(false);
  const speak = useCallback(
    async (text: string, pace?: number) => {
      setSpeaking(true);
      try {
        await speakText(text, lang, { fetch, playAudio: playAudioElement, fallbackSpeak: browserSpeak }, pace);
      } finally {
        setSpeaking(false);
      }
    },
    [lang],
  );
  return { speak, speaking };
}
