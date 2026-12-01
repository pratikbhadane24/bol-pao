// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chatComplete } from "@/server/sarvam/chat";
import { SarvamError } from "@/server/sarvam/http";
import { routeChat } from "@/server/sarvam/router";
import { jsonResponse, mockFetch, stubEnv } from "./helpers";

const reply = (content: string) =>
  jsonResponse({ choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }] });
const sentModel = (fetch: ReturnType<typeof mockFetch>, i: number) =>
  JSON.parse(fetch.mock.calls[i][1].body as string).model;
const msgs = [{ role: "user" as const, content: "hi" }];

describe("chat + routing", () => {
  beforeEach(stubEnv);
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("chatComplete posts to v2 completions and returns content", async () => {
    const fetch = mockFetch(reply("hello"));
    await expect(chatComplete("glm5.3", msgs, { maxTokens: 50 })).resolves.toBe("hello");
    expect(fetch.mock.calls[0][0]).toBe("https://api.sarvam.ai/v2/chat/completions");
    expect(JSON.parse(fetch.mock.calls[0][1].body as string)).toMatchObject({ model: "glm5.3", max_tokens: 50 });
  });

  it("turns reasoning off for deepseek so short replies are not eaten by thinking", async () => {
    const fetch = mockFetch(reply("ok"));
    await chatComplete("deepseekv4.1-flash-1017", msgs);
    expect(JSON.parse(fetch.mock.calls[0][1].body as string).reasoning_effort).toBe("none");
  });

  it("asks glm5.3 for low reasoning because it rejects none", async () => {
    const fetch = mockFetch(reply("ok"));
    await chatComplete("glm5.3", msgs);
    expect(JSON.parse(fetch.mock.calls[0][1].body as string).reasoning_effort).toBe("low");
  });

  it("gives every task enough token headroom for glm5.3 to think briefly and answer", async () => {
    const fetch = mockFetch(reply("a"), reply("b"), reply("c"));
    await routeChat("coach_tip", msgs);
    await routeChat("parse_intent", msgs);
    await routeChat("therapist_summary", msgs);
    for (let i = 0; i < 3; i++) {
      expect(JSON.parse(fetch.mock.calls[i][1].body as string).max_tokens).toBeGreaterThanOrEqual(200);
    }
  });

  it("therapist summaries go to glm5.3 first", async () => {
    const fetch = mockFetch(reply("summary"));
    await routeChat("therapist_summary", msgs);
    expect(sentModel(fetch, 0)).toBe("glm5.3");
  });

  it("coach tips fall back to glm5.3 when deepseek fails with 500", async () => {
    const fetch = mockFetch(jsonResponse({}, 500), reply("tip"));
    await expect(routeChat("coach_tip", msgs)).resolves.toBe("tip");
    expect(sentModel(fetch, 0)).toBe("deepseekv4.1-flash-1017");
    expect(sentModel(fetch, 1)).toBe("glm5.3");
  });

  it("does not retry on quota errors", async () => {
    const fetch = mockFetch(jsonResponse({}, 402));
    const err = await routeChat("parse_intent", msgs).catch((e: unknown) => e);
    expect((err as SarvamError).kind).toBe("quota");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("throws server error when chat has no choices", async () => {
    mockFetch(jsonResponse({ choices: [] }));
    const err = await chatComplete("glm5.3", msgs).catch((e: unknown) => e);
    expect((err as SarvamError).kind).toBe("server");
  });
});
