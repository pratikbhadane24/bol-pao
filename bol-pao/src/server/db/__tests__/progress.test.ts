// @vitest-environment node
import { describe, expect, it } from "vitest";
import { accuracyBySound, firstAndLatestPaths, weekStart } from "@/server/db/progress";
import type { Attempt } from "@/server/db/types";

const attempt = (over: Partial<Attempt>): Attempt => ({
  id: "a", profileId: "p", sessionId: "s", itemId: "w-cat", level: "word", outcome: "correct",
  sound: null, heard: "cat", audioPath: null, createdAt: "2026-11-25T10:00:00Z", ...over,
});

describe("progress helpers", () => {
  it("weekStart returns the Monday of the week", () => {
    expect(weekStart("2026-11-26T10:00:00Z")).toBe("2026-11-23");
    expect(weekStart("2026-11-23T00:00:00Z")).toBe("2026-11-23");
    expect(weekStart("2026-11-29T23:00:00Z")).toBe("2026-11-23");
  });

  it("accuracy per sound per week ignores unclear and unknown items", () => {
    const out = accuracyBySound(
      [
        attempt({ outcome: "substituted", sound: "k" }),
        attempt({ outcome: "correct" }),
        attempt({ outcome: "unclear" }),
        attempt({ itemId: "nope" }),
        attempt({ outcome: "correct", createdAt: "2026-12-01T10:00:00Z" }),
      ],
      "en-IN",
    );
    expect(out.k).toEqual([
      { week: "2026-11-23", accuracy: 0.5 },
      { week: "2026-11-30", accuracy: 1 },
    ]);
  });

  it("pairs first and latest recordings for items attempted twice with audio", () => {
    const out = firstAndLatestPaths([
      attempt({ audioPath: "p/2.webm", createdAt: "2026-11-27T00:00:00Z" }),
      attempt({ audioPath: "p/1.webm", createdAt: "2026-11-20T00:00:00Z" }),
      attempt({ itemId: "w-key", audioPath: "p/3.webm" }),
      attempt({ itemId: "w-key", audioPath: null }),
    ]);
    expect(out).toEqual([{ itemId: "w-cat", first: "p/1.webm", latest: "p/2.webm" }]);
  });
});
