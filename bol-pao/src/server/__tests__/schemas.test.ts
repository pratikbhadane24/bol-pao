import { describe, expect, it } from "vitest";
import { IdSchema } from "@/server/schemas";

describe("IdSchema", () => {
  it("lowercases ids so the same family maps to one recordings folder", () => {
    expect(IdSchema.parse("00000000-0000-4000-8000-00000000000A")).toBe("00000000-0000-4000-8000-00000000000a");
  });

  it("still rejects anything that is not a uuid", () => {
    expect(() => IdSchema.parse("../etc")).toThrow();
  });
});
