import "server-only";
import { z } from "zod";
import { SarvamError, sarvamFetch } from "./http";

export type ChatModel = "deepseekv4.1-flash-1017" | "glm5.3";

export interface ChatMessage {
  readonly role: "system" | "user" | "assistant";
  readonly content: string;
}

// Both models reason before answering, and reasoning tokens count against max_tokens.
// DeepSeek accepts "none"; GLM only accepts low | high | max (verified live 2026-11-27).
const REASONING_EFFORT: Readonly<Record<ChatModel, "none" | "low">> = {
  "deepseekv4.1-flash-1017": "none",
  "glm5.3": "low",
};

const ChatResponse = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })),
});

export async function chatComplete(
  model: ChatModel,
  messages: readonly ChatMessage[],
  opts: { readonly maxTokens?: number; readonly json?: boolean } = {},
): Promise<string> {
  const body = {
    model,
    messages,
    max_tokens: opts.maxTokens ?? 300,
    temperature: 0.4,
    reasoning_effort: REASONING_EFFORT[model],
    ...(opts.json ? { response_format: { type: "json_object" } } : {}),
  };
  const raw = await sarvamFetch("/v2/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const parsed = ChatResponse.safeParse(raw);
  const content = parsed.success ? parsed.data.choices[0]?.message.content : null;
  if (!content) {
    throw new SarvamError("server", "Empty chat response");
  }
  return content.trim();
}
