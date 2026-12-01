import { ok } from "@/lib/api-response";
import { getServerEnv } from "@/lib/env";

/** Lets the UI show "voice key not set" instead of failing mid-game when SARVAM_API_KEY is missing. */
export function GET(): Response {
  return ok({ voiceReady: getServerEnv().sarvamApiKey !== null });
}
