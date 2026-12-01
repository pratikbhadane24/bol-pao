"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/client-api";

/** Shown when the server has no SARVAM_API_KEY: the app still opens, but listening and speaking are off. */
export function VoiceKeyBanner() {
  const [isVoiceReady, setIsVoiceReady] = useState<boolean | null>(null);

  useEffect(() => {
    apiGet<{ voiceReady: boolean }>("/api/health")
      .then((h) => setIsVoiceReady(h.voiceReady))
      .catch(() => setIsVoiceReady(null));
  }, []);

  if (isVoiceReady !== false) return null;
  return (
    <p role="status" className="rounded-2xl bg-marigold/20 p-4 text-lg">
      <strong>Voice key not set.</strong> Listening and speaking are off. Add <code>SARVAM_API_KEY</code> to{" "}
      <code>.env</code> and restart to turn them on.
    </p>
  );
}
