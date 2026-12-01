import { describe, expect, it } from "vitest";
import { sortFamilies, statusColour } from "@/features/therapist/status";

const base = { flags: [], latest: null, reviewed: false, daysSinceLastSession: 0 } as const;

describe("statusColour", () => {
  it.each([
    ["red for any red flag", { ...base, flags: ["lost_words"] as const, latest: "on_track" as const, reviewed: true }, "red"],
    ["red for specialist", { ...base, latest: "specialist" as const }, "red"],
    ["amber for practise", { ...base, latest: "practise" as const }, "amber"],
    ["amber for unreviewed on track", { ...base, latest: "on_track" as const, reviewed: false }, "amber"],
    ["amber when inactive over 3 days", { ...base, latest: "on_track" as const, reviewed: true, daysSinceLastSession: 4 }, "amber"],
    ["green for reviewed and active", { ...base, latest: "on_track" as const, reviewed: true, daysSinceLastSession: 1 }, "green"],
    ["grey with no screening", { ...base }, "grey"],
  ])("%s", (_name, input, colour) => {
    expect(statusColour({ ...input, flags: [...input.flags] })).toBe(colour);
  });
});

describe("sortFamilies", () => {
  it("orders red, amber, green, grey", () => {
    const rows = ["grey", "green", "red", "amber"].map((c) => ({ colour: c as never, name: c }));
    expect(sortFamilies(rows).map((r) => r.colour)).toEqual(["red", "amber", "green", "grey"]);
  });
});
