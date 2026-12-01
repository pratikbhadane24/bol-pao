import type { VoiceTurn } from "@/audio/listen";
import type { IntentName } from "@/content/types";

export type Heard =
  | { kind: "heard"; transcript: string; intent: IntentName | null }
  | { kind: "silence" }
  | { kind: "noisy" }
  | { kind: "denied" }
  | { kind: "service" };

export interface HearDeps {
  listen(): Promise<VoiceTurn>;
  transcribe(blob: Blob): Promise<{ transcript: string; serviceIssue: boolean }>;
  classify(text: string): Promise<IntentName | null>;
}

/** One conversational turn with an adult: listen, transcribe, classify intent. */
export async function hear(deps: HearDeps): Promise<Heard> {
  const turn = await deps.listen();
  if (turn.kind === "mic_denied") return { kind: "denied" };
  if (turn.kind === "too_noisy") return { kind: "noisy" };
  if (turn.kind === "silence") return { kind: "silence" };
  const { transcript, serviceIssue } = await deps.transcribe(turn.blob);
  if (serviceIssue) return { kind: "service" };
  if (!transcript.trim()) return { kind: "silence" };
  return { kind: "heard", transcript, intent: await deps.classify(transcript) };
}
