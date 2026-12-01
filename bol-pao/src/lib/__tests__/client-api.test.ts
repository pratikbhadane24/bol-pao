import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost, apiPostForm, demoRefusal } from "@/lib/client-api";
import { log } from "@/lib/log";

describe("client api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns data from a success envelope", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: true, data: { a: 1 }, error: null })));
    await expect(apiGet("/x")).resolves.toEqual({ a: 1 });
  });

  it("throws ApiError with the server message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false, data: null, error: "nope" }, { status: 404 })));
    const err = await apiPost("/x", {}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(404);
    expect((err as ApiError).message).toBe("nope");
  });

  it("throws on non-JSON responses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 500 })));
    await expect(apiGet("/x")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("client api form + delete", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts multipart audio with fields", async () => {
    const fetchFn = vi.fn(async (_u: string, init: RequestInit) => {
      const form = init.body as FormData;
      return Response.json({ success: true, data: { lang: form.get("lang"), hasAudio: form.get("audio") instanceof Blob }, error: null });
    });
    vi.stubGlobal("fetch", fetchFn);
    await expect(apiPostForm("/x", { lang: "en-IN" }, new Blob(["a"]))).resolves.toEqual({ lang: "en-IN", hasAudio: true });
  });

  it("sends DELETE", async () => {
    const fetchFn = vi.fn(async () => Response.json({ success: true, data: { deleted: "1" }, error: null }));
    vi.stubGlobal("fetch", fetchFn);
    await apiDelete("/x/1");
    expect(fetchFn).toHaveBeenCalledWith("/x/1", { method: "DELETE" });
  });

  it("sends PATCH with a JSON body", async () => {
    const fetchFn = vi.fn(async () => Response.json({ success: true, data: { lang: "hi-IN" }, error: null }));
    vi.stubGlobal("fetch", fetchFn);
    expect(await apiPatch("/x/1", { lang: "hi-IN" })).toEqual({ lang: "hi-IN" });
    expect(fetchFn).toHaveBeenCalledWith("/x/1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang: "hi-IN" }),
    });
  });
});

describe("log", () => {
  it("writes structured JSON lines at each level", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    log.info("a", { x: 1 });
    log.warn("b");
    log.error("c");
    expect(JSON.parse(info.mock.calls[0][0] as string)).toMatchObject({ level: "info", msg: "a", x: 1 });
    expect(warn).toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });
});

describe("demoRefusal", () => {
  it("returns the server's words when the public demo refuses a request", () => {
    expect(demoRefusal(new ApiError(403, "The demo families stay on the public demo."))).toBe("The demo families stay on the public demo.");
    expect(demoRefusal(new ApiError(429, "Too many tries."))).toBe("Too many tries.");
  });

  it("returns null for other failures, so callers keep their own message", () => {
    expect(demoRefusal(new ApiError(500, "Something went wrong"))).toBeNull();
    expect(demoRefusal(new Error("offline"))).toBeNull();
  });
});
