import "server-only";
import { getServerEnv } from "@/lib/env";

const DEFAULT_BASE_URL = "https://api.sarvam.ai";

function baseUrl(): string {
  return process.env.SARVAM_BASE_URL || DEFAULT_BASE_URL;
}
const TIMEOUT_MS = 15_000;

export type SarvamErrorKind = "auth" | "quota" | "rate_limit" | "server" | "network" | "not_configured";

export class SarvamError extends Error {
  readonly kind: SarvamErrorKind;

  constructor(kind: SarvamErrorKind, message: string) {
    super(message);
    this.name = "SarvamError";
    this.kind = kind;
  }
}

function kindForStatus(status: number): SarvamErrorKind {
  if (status === 401 || status === 403) return "auth";
  if (status === 402) return "quota";
  if (status === 429) return "rate_limit";
  return "server";
}

export async function sarvamFetch(path: string, init: RequestInit): Promise<unknown> {
  const key = getServerEnv().sarvamApiKey;
  if (!key) throw new SarvamError("not_configured", "SARVAM_API_KEY not set");
  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", key);

  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new SarvamError("network", err instanceof Error ? err.message : "Network error");
  }

  if (!res.ok) {
    throw new SarvamError(kindForStatus(res.status), `Sarvam ${path} failed with ${res.status}`);
  }
  return res.json();
}
