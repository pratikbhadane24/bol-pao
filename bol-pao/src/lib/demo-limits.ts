/**
 * Guards for the public live demo (PUBLIC_DEMO=true). The demo has no login, so without these
 * anyone could spend the Sarvam credit or delete the two demo families judges are shown.
 * Counters live in memory: the demo runs as one container, and a restart simply resets them.
 */

/** The two families loaded by db/02_seed.sql. */
export const DEMO_FAMILY_IDS = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];

/** Routes that call Sarvam and cost money. */
const PAID_PATHS = ["/api/tts", "/api/stt", "/api/attempts", "/api/coach", "/api/intent", "/api/therapist/summary"];

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MAX_TRACKED_KEYS = 10_000;

interface Window {
  readonly limit: number;
  readonly windowMs: number;
}

export interface DemoLimits {
  readonly perIp: Window;
  readonly global: Window;
}

/** A 10-minute practice session makes roughly 40 paid calls; 2,500 a day caps spend near ₹500. */
export const DEFAULT_DEMO_LIMITS: DemoLimits = {
  perIp: { limit: 150, windowMs: 10 * MINUTE_MS },
  global: { limit: 2_500, windowMs: DAY_MS },
};

export interface DemoRequest {
  readonly path: string;
  readonly method: string;
  readonly ip: string;
  readonly now: number;
}

export type DemoDecision =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly status: 429; readonly error: string; readonly retryAfterSec?: number };

export interface DemoLimiter {
  check(req: DemoRequest): DemoDecision;
}

export function isPublicDemo(env: Readonly<Record<string, string | undefined>>): boolean {
  return env.PUBLIC_DEMO === "true";
}

/**
 * Best-effort visitor address. These headers can be forged by a client that reaches the server
 * directly, so the per-visitor limit is only for fairness; the daily total is what caps spend.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return headers.get("cf-connecting-ip") || forwarded || headers.get("x-real-ip") || "unknown";
}

const isPaid = (path: string): boolean => PAID_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/** True when the public demo must keep this family. Pass the id after IdSchema parsing (lower case). */
export function isProtectedDemoFamily(id: string, env: Readonly<Record<string, string | undefined>>): boolean {
  return isPublicDemo(env) && DEMO_FAMILY_IDS.includes(id.toLowerCase());
}

export const PROTECTED_FAMILY_MESSAGE = "The demo families stay on the public demo. Add your own family to try deleting.";

interface Counter {
  readonly start: number;
  readonly count: number;
}

export function createDemoLimiter(limits: DemoLimits = DEFAULT_DEMO_LIMITS): DemoLimiter {
  const perIp = new Map<string, Counter>();
  const global = new Map<string, Counter>();

  /** Returns seconds until the window resets when full, or null after counting the call. */
  const take = (counters: Map<string, Counter>, key: string, window: Window, now: number): number | null => {
    const current = counters.get(key);
    const fresh = !current || now - current.start >= window.windowMs;
    const counter = fresh ? { start: now, count: 0 } : current;
    if (counter.count >= window.limit) return Math.max(1, Math.ceil((counter.start + window.windowMs - now) / 1000));
    if (counters.size >= MAX_TRACKED_KEYS && !counters.has(key)) counters.clear();
    counters.set(key, { start: counter.start, count: counter.count + 1 });
    return null;
  };

  const peekFull = (counters: Map<string, Counter>, key: string, window: Window, now: number): boolean => {
    const current = counters.get(key);
    return !!current && now - current.start < window.windowMs && current.count >= window.limit;
  };

  return {
    check({ path, method, ip, now }) {
      if (method !== "POST" || !isPaid(path)) return { allowed: true };

      if (peekFull(global, "all", limits.global, now)) {
        return { allowed: false, status: 429, error: "The public demo has used today's voice budget. Please try again tomorrow." };
      }
      const ipWait = take(perIp, ip, limits.perIp, now);
      if (ipWait !== null) {
        return { allowed: false, status: 429, error: "Too many tries in a short time. Please wait a few minutes.", retryAfterSec: ipWait };
      }
      const globalWait = take(global, "all", limits.global, now);
      if (globalWait !== null) {
        return { allowed: false, status: 429, error: "The public demo has used today's voice budget. Please try again tomorrow.", retryAfterSec: globalWait };
      }
      return { allowed: true };
    },
  };
}
