import type { Level } from "@/content/types";
import type { Outcome } from "./scoring";

export const LEVEL_UP_STREAK = 3;
const ORDER: readonly Level[] = ["word", "phrase", "sentence"];

export function nextLevel(current: Level, streak: number): Level {
  if (streak < LEVEL_UP_STREAK) return current;
  return ORDER[Math.min(ORDER.indexOf(current) + 1, ORDER.length - 1)];
}

export function updateStreak(streak: number, outcome: Outcome): number {
  if (outcome === "correct") return streak + 1;
  if (outcome === "unclear") return streak;
  return 0;
}
