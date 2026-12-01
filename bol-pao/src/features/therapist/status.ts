import type { RedFlag } from "@/domain/flags";
import type { ScreeningResult } from "@/domain/screening";

export type StatusColour = "red" | "amber" | "green" | "grey";
export const INACTIVE_DAYS = 3;

export interface StatusInput {
  readonly flags: readonly RedFlag[];
  readonly latest: ScreeningResult | null;
  readonly reviewed: boolean;
  readonly daysSinceLastSession: number | null;
}

export function statusColour(input: StatusInput): StatusColour {
  if (input.flags.length > 0 || input.latest === "specialist") return "red";
  if (input.latest === null) return "grey";
  const inactive = input.daysSinceLastSession === null || input.daysSinceLastSession > INACTIVE_DAYS;
  if (input.latest === "practise" || !input.reviewed || inactive) return "amber";
  return "green";
}

const ORDER: Readonly<Record<StatusColour, number>> = { red: 0, amber: 1, green: 2, grey: 3 };

export function sortFamilies<T extends { readonly colour: StatusColour }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => ORDER[a.colour] - ORDER[b.colour]);
}

export function daysSince(iso: string | null, now: Date = new Date()): number | null {
  if (!iso) return null;
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}
