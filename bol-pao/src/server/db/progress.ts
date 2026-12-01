import { getPack } from "@/content";
import type { LangCode, PracticeItem } from "@/content/types";
import type { Attempt, WeeklyAccuracy } from "./types";

export function weekStart(iso: string): string {
  const d = new Date(iso);
  const day = (d.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return monday.toISOString().slice(0, 10);
}

function itemIndex(lang: LangCode): ReadonlyMap<string, PracticeItem> {
  const pack = getPack(lang);
  return new Map([...pack.screeningItems, ...pack.practiceItems, ...pack.strokeItems].map((i) => [i.id, i]));
}

type Tally = Record<string, Record<string, { right: number; total: number }>>;

export function accuracyBySound(attempts: readonly Attempt[], lang: LangCode): Record<string, WeeklyAccuracy[]> {
  const items = itemIndex(lang);
  const tally = attempts.reduce<Tally>((acc, a) => {
    const item = items.get(a.itemId);
    if (!item || a.outcome === "unclear") return acc;
    const week = weekStart(a.createdAt);
    return item.sounds.reduce<Tally>((inner, s) => {
      const right = a.outcome === "correct" || a.sound !== s ? 1 : 0;
      const prev = inner[s]?.[week] ?? { right: 0, total: 0 };
      return { ...inner, [s]: { ...inner[s], [week]: { right: prev.right + right, total: prev.total + 1 } } };
    }, acc);
  }, {});

  return Object.fromEntries(
    Object.entries(tally).map(([sound, weeks]) => [
      sound,
      Object.entries(weeks)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([week, t]) => ({ week, accuracy: Math.round((t.right / t.total) * 100) / 100 })),
    ]),
  );
}

export function firstAndLatestPaths(attempts: readonly Attempt[]): { itemId: string; first: string; latest: string }[] {
  const byItem = attempts
    .filter((a) => a.audioPath)
    .reduce<Record<string, Attempt[]>>((acc, a) => ({ ...acc, [a.itemId]: [...(acc[a.itemId] ?? []), a] }), {});
  return Object.entries(byItem)
    .filter(([, list]) => list.length >= 2)
    .map(([itemId, list]) => {
      const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { itemId, first: sorted[0].audioPath as string, latest: sorted[sorted.length - 1].audioPath as string };
    });
}
