import { describe, expect, it } from "vitest";
import { DEMO_FAMILY_IDS, clientIp, createDemoLimiter, isProtectedDemoFamily, isPublicDemo } from "@/lib/demo-limits";

const LIMITS = { perIp: { limit: 2, windowMs: 1_000 }, global: { limit: 3, windowMs: 10_000 } };
const T0 = 1_000_000;

describe("isPublicDemo", () => {
  it("is on only with an explicit PUBLIC_DEMO=true", () => {
    expect(isPublicDemo({ PUBLIC_DEMO: "true" })).toBe(true);
    expect(isPublicDemo({ PUBLIC_DEMO: "1" })).toBe(false);
    expect(isPublicDemo({})).toBe(false);
  });
});

describe("clientIp", () => {
  it("prefers Cloudflare's client address, then the first forwarded address", () => {
    expect(clientIp(new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientIp(new Headers({ "x-forwarded-for": "2.2.2.2, 10.0.0.1" }))).toBe("2.2.2.2");
    expect(clientIp(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe("3.3.3.3");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("createDemoLimiter", () => {
  it("lets free reads through without counting them", () => {
    const limiter = createDemoLimiter(LIMITS);
    for (let i = 0; i < 10; i++) {
      expect(limiter.check({ path: "/api/profiles", method: "GET", ip: "a", now: T0 }).allowed).toBe(true);
    }
  });

  it("limits paid voice calls per visitor and says when to retry", () => {
    const limiter = createDemoLimiter(LIMITS);
    const call = (now: number) => limiter.check({ path: "/api/tts", method: "POST", ip: "a", now });
    expect(call(T0).allowed).toBe(true);
    expect(call(T0 + 10).allowed).toBe(true);
    const blocked = call(T0 + 20);
    expect(blocked).toMatchObject({ allowed: false, status: 429 });
    expect(blocked.allowed === false && blocked.retryAfterSec).toBe(1);
    expect(call(T0 + 1_000).allowed).toBe(true);
  });

  it("counts every paid route, including nested ones", () => {
    const limiter = createDemoLimiter(LIMITS);
    expect(limiter.check({ path: "/api/attempts", method: "POST", ip: "a", now: T0 }).allowed).toBe(true);
    expect(limiter.check({ path: "/api/therapist/summary", method: "POST", ip: "a", now: T0 }).allowed).toBe(true);
    expect(limiter.check({ path: "/api/coach", method: "POST", ip: "a", now: T0 }).allowed).toBe(false);
  });

  it("caps total paid calls across all visitors", () => {
    const limiter = createDemoLimiter(LIMITS);
    expect(limiter.check({ path: "/api/stt", method: "POST", ip: "a", now: T0 }).allowed).toBe(true);
    expect(limiter.check({ path: "/api/stt", method: "POST", ip: "b", now: T0 }).allowed).toBe(true);
    expect(limiter.check({ path: "/api/stt", method: "POST", ip: "c", now: T0 }).allowed).toBe(true);
    const blocked = limiter.check({ path: "/api/stt", method: "POST", ip: "d", now: T0 });
    expect(blocked).toMatchObject({ allowed: false, status: 429 });
    expect(blocked.allowed === false && blocked.error).toMatch(/today/i);
  });

  it("does not spend the shared budget on calls a visitor's own limit already refused", () => {
    const limiter = createDemoLimiter(LIMITS);
    for (let i = 0; i < 5; i++) limiter.check({ path: "/api/tts", method: "POST", ip: "a", now: T0 });
    expect(limiter.check({ path: "/api/tts", method: "POST", ip: "b", now: T0 }).allowed).toBe(true);
  });

  it("protects the demo families only on the public demo, whatever the id's case", () => {
    expect(isProtectedDemoFamily(DEMO_FAMILY_IDS[0], { PUBLIC_DEMO: "true" })).toBe(true);
    expect(isProtectedDemoFamily(DEMO_FAMILY_IDS[1].toUpperCase(), { PUBLIC_DEMO: "true" })).toBe(true);
    expect(isProtectedDemoFamily(DEMO_FAMILY_IDS[0], {})).toBe(false);
    expect(isProtectedDemoFamily("11111111-1111-4111-8111-111111111111", { PUBLIC_DEMO: "true" })).toBe(false);
  });
});
