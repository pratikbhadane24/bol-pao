import "server-only";
import { ZodError, type ZodType } from "zod";
import { fail } from "@/lib/api-response";
import { log } from "@/lib/log";
import { RepoError } from "@/server/db/repo";
import { SarvamError } from "@/server/sarvam/http";
import { MAX_AUDIO_BYTES } from "./schemas";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const raw: unknown = await req.json().catch(() => {
    throw new HttpError(400, "Body must be JSON");
  });
  return schema.parse(raw);
}

export async function parseAudioForm<T>(req: Request, schema: ZodType<T>): Promise<{ fields: T; audio: File }> {
  const form = await req.formData().catch(() => {
    throw new HttpError(400, "Body must be multipart form data");
  });
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0) throw new HttpError(400, "Missing audio");
  if (audio.size > MAX_AUDIO_BYTES) throw new HttpError(413, "Recording too long");
  const fields = schema.parse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "audio")));
  return { fields, audio };
}

export function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) return fail(err.message, err.status);
  if (err instanceof ZodError) return fail(`Invalid request: ${err.issues[0]?.path.join(".") || "body"}`, 400);
  if (err instanceof SarvamError && err.kind === "not_configured") {
    return fail("Voice key not set. Add SARVAM_API_KEY to .env and restart.", 503);
  }
  if (err instanceof SarvamError) {
    log.error("sarvam failure", { kind: err.kind, message: err.message });
    return fail("Speech service unavailable", 502);
  }
  if (err instanceof RepoError) {
    log.error("db failure", { message: err.message });
    return fail("Could not save or load data", 500);
  }
  log.error("unexpected error", { message: err instanceof Error ? err.message : String(err) });
  return fail("Something went wrong", 500);
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function isServiceHiccup(err: unknown): boolean {
  return err instanceof SarvamError && err.kind !== "auth" && err.kind !== "not_configured";
}
