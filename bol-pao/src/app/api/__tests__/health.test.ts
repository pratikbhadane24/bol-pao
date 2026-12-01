// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const route = await import("@/app/api/health/route");

describe("GET /api/health", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reports voice as not ready when SARVAM_API_KEY is missing", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    expect((await route.GET().json()).data).toEqual({ voiceReady: false });
  });

  it("reports voice as ready when the key is set", async () => {
    vi.stubEnv("SARVAM_API_KEY", "sk");
    expect((await route.GET().json()).data).toEqual({ voiceReady: true });
  });
});
