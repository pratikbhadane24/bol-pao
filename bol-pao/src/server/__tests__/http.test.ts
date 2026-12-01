// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { RepoError } from "@/server/db/repo";
import { HttpError, errorResponse, handle, isServiceHiccup, parseJson } from "@/server/http";
import { SarvamError } from "@/server/sarvam/http";

vi.mock("@/server/db/client", () => ({ getDb: vi.fn() }));

describe("errorResponse", () => {
  it.each([
    [new HttpError(413, "big"), 413],
    [new SarvamError("auth", "bad key"), 502],
    [new RepoError("boom"), 500],
    [new Error("weird"), 500],
    ["string thrown", 500],
  ])("maps %s to %i", (err, code) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(errorResponse(err).status).toBe(code);
  });

  it("never leaks internal messages", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await errorResponse(new RepoError("password=hunter2")).json()).error).toBe("Could not save or load data");
  });
});

describe("missing voice key", () => {
  it("answers 503 with a plain 'key not set' message the UI can show", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = errorResponse(new SarvamError("not_configured", "SARVAM_API_KEY not set"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("Voice key not set. Add SARVAM_API_KEY to .env and restart.");
  });

  it("is not treated as a passing hiccup, so the user sees the real reason", () => {
    expect(isServiceHiccup(new SarvamError("not_configured", "x"))).toBe(false);
    expect(isServiceHiccup(new SarvamError("network", "x"))).toBe(true);
  });
});

describe("parseJson + handle", () => {
  const route = handle(async (req: Request) => Response.json(await parseJson(req, z.object({ a: z.number() }))));

  it("rejects non-JSON bodies with 400", async () => {
    const res = await route(new Request("http://x", { method: "POST", body: "not json" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Body must be JSON");
  });

  it("names the invalid field", async () => {
    const res = await route(new Request("http://x", { method: "POST", body: JSON.stringify({ a: "x" }) }));
    expect((await res.json()).error).toBe("Invalid request: a");
  });
});
