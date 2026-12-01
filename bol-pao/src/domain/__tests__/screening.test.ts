import { describe, expect, it } from "vitest";
import type { AttemptResult } from "@/domain/scoring";
import { summarizeScreening } from "@/domain/screening";

const r = (outcome: AttemptResult["outcome"], sound: string | null = null): AttemptResult => ({ outcome, sound, heard: "x" });
const many = (n: number, res: AttemptResult) => Array.from({ length: n }, () => res);

describe("summarizeScreening", () => {
  it("8 of 10 correct with no flags is on track", () => {
    const out = summarizeScreening([...many(8, r("correct")), ...many(2, r("substituted", "k"))], []);
    expect(out).toEqual({ result: "on_track", accuracy: 0.8, weakSounds: ["k"] });
  });

  it("5 of 10 is practise", () => {
    expect(summarizeScreening([...many(5, r("correct")), ...many(5, r("missing", "s"))], []).result).toBe("practise");
  });

  it("3 of 10 is specialist", () => {
    expect(summarizeScreening([...many(3, r("correct")), ...many(7, r("missing", "s"))], []).result).toBe("specialist");
  });

  it("any red flag means specialist even when all correct", () => {
    expect(summarizeScreening(many(10, r("correct")), ["no_response_to_name"]).result).toBe("specialist");
  });

  it("unclear results are left out of accuracy", () => {
    const out = summarizeScreening([...many(4, r("correct")), r("substituted", "k"), ...many(5, r("unclear"))], []);
    expect(out.accuracy).toBe(0.8);
  });

  it("weak sounds are ordered by error count", () => {
    const out = summarizeScreening(
      [r("substituted", "s"), r("substituted", "k"), r("missing", "k"), r("correct")],
      [],
    );
    expect(out.weakSounds).toEqual(["k", "s"]);
  });

  it("no scorable answers gives specialist with zero accuracy", () => {
    expect(summarizeScreening(many(3, r("unclear")), [])).toEqual({ result: "specialist", accuracy: 0, weakSounds: [] });
  });
});
