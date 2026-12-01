// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

const req = (path: string, method = "GET") =>
  new NextRequest(`http://localhost${path}`, { method, headers: { "x-forwarded-for": "9.9.9.9" } });

describe("middleware", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("passes requests through when the public demo guards are off", async () => {
    vi.stubEnv("PUBLIC_DEMO", "");
    const res = middleware(req("/api/tts", "POST"));
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("answers 429 with Retry-After once a visitor uses up their voice calls", async () => {
    vi.stubEnv("PUBLIC_DEMO", "true");
    let res = middleware(req("/api/tts", "POST"));
    for (let i = 0; i < 200 && res.status !== 429; i++) res = middleware(req("/api/tts", "POST"));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
  });
});
