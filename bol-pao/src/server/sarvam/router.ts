import "server-only";
import { type ChatMessage, type ChatModel, chatComplete } from "./chat";
import { SarvamError } from "./http";

export type ChatTask = "coach_tip" | "parse_intent" | "therapist_summary";

const FAST: ChatModel = "deepseekv4.1-flash-1017";
const SMART: ChatModel = "glm5.3";

const ROUTES: Readonly<Record<ChatTask, { primary: ChatModel; fallback: ChatModel; maxTokens: number; json: boolean }>> = {
  coach_tip: { primary: FAST, fallback: SMART, maxTokens: 250, json: false },
  parse_intent: { primary: FAST, fallback: SMART, maxTokens: 200, json: true },
  therapist_summary: { primary: SMART, fallback: FAST, maxTokens: 600, json: false },
};

function isRetryable(err: unknown): boolean {
  return err instanceof SarvamError && ["server", "rate_limit", "network"].includes(err.kind);
}

export async function routeChat(task: ChatTask, messages: readonly ChatMessage[]): Promise<string> {
  const route = ROUTES[task];
  const opts = { maxTokens: route.maxTokens, json: route.json };
  try {
    return await chatComplete(route.primary, messages, opts);
  } catch (err) {
    if (!isRetryable(err)) throw err;
    return chatComplete(route.fallback, messages, opts);
  }
}
