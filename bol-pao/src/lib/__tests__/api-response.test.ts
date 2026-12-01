import { describe, expect, it } from "vitest";
import { fail, ok } from "@/lib/api-response";

describe("api envelope", () => {
  it("ok wraps data with status 200", async () => {
    const res = ok({ a: 1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: { a: 1 }, error: null });
  });

  it("fail wraps error with given status", async () => {
    const res = fail("x", 400);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ success: false, data: null, error: "x" });
  });
});
