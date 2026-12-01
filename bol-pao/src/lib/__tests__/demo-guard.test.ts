import { describe, expect, it } from "vitest";
import { isApiAllowed } from "@/lib/demo-guard";

describe("isApiAllowed", () => {
  it("allows everything outside production", () => {
    expect(isApiAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(isApiAllowed({ NODE_ENV: "test" })).toBe(true);
  });

  it("blocks the unauthenticated API in production by default", () => {
    expect(isApiAllowed({ NODE_ENV: "production" })).toBe(false);
    expect(isApiAllowed({ NODE_ENV: "production", ALLOW_UNAUTHENTICATED_DEMO: "yes" })).toBe(false);
  });

  it("allows production only with an explicit opt-in", () => {
    expect(isApiAllowed({ NODE_ENV: "production", ALLOW_UNAUTHENTICATED_DEMO: "true" })).toBe(true);
  });
});
