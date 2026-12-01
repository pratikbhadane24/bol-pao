import { fillLine } from "@/content";
import type { LanguagePack, Level, PracticeItem } from "@/content/types";
import type { ScreeningResult } from "@/domain/screening";

export const GAME_LENGTH = 8;

export function pickItems(
  pack: LanguagePack,
  weakSounds: readonly string[],
  level: Level,
  kind: "child" | "stroke",
  count = GAME_LENGTH,
  exclude: readonly string[] = [],
): PracticeItem[] {
  const pool = (kind === "stroke" ? pack.strokeItems : pack.practiceItems.filter((i) => i.level === level)).filter(
    (i) => !exclude.includes(i.id),
  );
  const weak = pool.filter((i) => i.sounds.some((s) => weakSounds.includes(s)));
  const rest = pool.filter((i) => !weak.includes(i));
  return [...weak, ...rest].slice(0, count);
}

function joinSounds(pack: LanguagePack, sounds: readonly string[]): string {
  const quoted = sounds.slice(0, 2).map((s) => `'${pack.soundNames?.[s] ?? s}'`);
  return quoted.join(` ${pack.andWord ?? "and"} `);
}

export function screeningMessage(
  pack: LanguagePack,
  name: string,
  summary: { result: ScreeningResult; weakSounds: readonly string[] },
): string {
  if (summary.result === "on_track") return fillLine(pack.lines.screeningOnTrack, { name });
  if (summary.result === "practise") return fillLine(pack.lines.screeningPractise, { name, sounds: joinSounds(pack, summary.weakSounds) });
  return pack.lines.screeningSpecialist;
}
