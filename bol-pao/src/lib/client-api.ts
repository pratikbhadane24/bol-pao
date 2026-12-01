import type { ApiEnvelope } from "./api-response";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function unwrap<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !json?.success || json.data === null) {
    throw new ApiError(res.status, json?.error ?? `Request failed (${res.status})`);
  }
  return json.data;
}

export async function apiGet<T>(url: string): Promise<T> {
  return unwrap<T>(await fetch(url, { cache: "no-store" }));
}

const sendJson = async <T,>(method: "POST" | "PATCH", url: string, body: unknown): Promise<T> =>
  unwrap<T>(await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  return sendJson<T>("POST", url, body);
}

export async function apiPatch<T>(url: string, body: unknown): Promise<T> {
  return sendJson<T>("PATCH", url, body);
}

export async function apiPostForm<T>(url: string, fields: Record<string, string>, audio: Blob): Promise<T> {
  const form = new FormData();
  form.append("audio", audio, "audio.webm");
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  return unwrap<T>(await fetch(url, { method: "POST", body: form }));
}

export async function apiDelete<T>(url: string): Promise<T> {
  return unwrap<T>(await fetch(url, { method: "DELETE" }));
}

/** The public demo's own explanation when it refuses a request (protected family, rate limit), else null. */
export function demoRefusal(err: unknown): string | null {
  return err instanceof ApiError && (err.status === 403 || err.status === 429) ? err.message : null;
}
