import { getPack } from "@/content";
import type { LangCode, PracticeItem } from "@/content/types";

export function findItem(lang: LangCode, itemId: string): PracticeItem | null {
  const pack = getPack(lang);
  return [...pack.screeningItems, ...pack.practiceItems, ...pack.strokeItems].find((i) => i.id === itemId) ?? null;
}
