// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError, sarvamFetch } from "@/server/sarvam/http";
import { jsonResponse, mockFetch, stubEnv } from "./helpers";

describe("sarvamFetch", () => {
  beforeEach(stubEnv);
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the subscription key header to api.sarvam.ai", async () => {
    const fetch = mockFetch(jsonResponse({ ok: 1 }));
    await expect(sarvamFetch("/x", { method: "POST" })).resolves.toEqual({ ok: 1 });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.sarvam.ai/x");
    expect(new Headers(init.headers).get("api-subscription-key")).toBe("test-key");
  });

  it.each([
    [403, "auth"],
    [402, "quota"],
    [429, "rate_limit"],
    [500, "server"],
    [503, "server"],
  ])("maps status %i to %s", async (status, kind) => {
    mockFetch(jsonResponse({ error: { message: "nope" } }, status));
    const err = await sarvamFetch("/x", {}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SarvamError);
    expect((err as SarvamError).kind).toBe(kind);
  });

  it("fails fast with not_configured and never calls Sarvam when the key is not set", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    const fetch = mockFetch(jsonResponse({ ok: 1 }));
    const err = await sarvamFetch("/x", {}).catch((e: unknown) => e);
    expect((err as SarvamError).kind).toBe("not_configured");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("maps a thrown fetch to network", async () => {
    mockFetch(new TypeError("offline"));
    const err = await sarvamFetch("/x", {}).catch((e: unknown) => e);
    expect((err as SarvamError).kind).toBe("network");
  });
});
