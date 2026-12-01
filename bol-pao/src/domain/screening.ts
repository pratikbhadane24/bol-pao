import type { RedFlag } from "./flags";
import type { AttemptResult } from "./scoring";

export type ScreeningResult = "on_track" | "practise" | "specialist";

export const ON_TRACK_ACCURACY = 0.8;
export const PRACTISE_ACCURACY = 0.4;
/** Fewer scorable answers than this and the check is not graded at all. */
export const MIN_SCORABLE_ANSWERS = 6;

export function countScorable(results: readonly AttemptResult[]): number {
  return results.filter((r) => r.outcome !== "unclear").length;
}

export interface ScreeningSummary {
  readonly result: ScreeningResult;
  readonly accuracy: number;
  readonly weakSounds: string[];
}

function rankWeakSounds(results: readonly AttemptResult[]): string[] {
  const counts = results.reduce<Record<string, number>>((acc, r) => {
    if (r.outcome === "correct" || r.outcome === "unclear" || !r.sound) return acc;
    return { ...acc, [r.sound]: (acc[r.sound] ?? 0) + 1 };
  }, {});
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
}

export function summarizeScreening(results: readonly AttemptResult[], flags: readonly RedFlag[]): ScreeningSummary {
  const scorable = results.filter((r) => r.outcome !== "unclear");
  const correct = scorable.filter((r) => r.outcome === "correct").length;
  const accuracy = scorable.length === 0 ? 0 : Math.round((correct / scorable.length) * 100) / 100;
  const weakSounds = rankWeakSounds(scorable);

  let result: ScreeningResult = "specialist";
  if (flags.length === 0 && accuracy >= ON_TRACK_ACCURACY) result = "on_track";
  else if (flags.length === 0 && accuracy >= PRACTISE_ACCURACY) result = "practise";

  return { result, accuracy, weakSounds };
}
