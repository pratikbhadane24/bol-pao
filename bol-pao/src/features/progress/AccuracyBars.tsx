import type { WeeklyAccuracy } from "@/server/db/types";

const pct = (n: number) => `${Math.round(n * 100)}%`;

function describeRow(sound: string, weeks: readonly WeeklyAccuracy[]): string {
  return `${sound}: ${weeks.map((w, i) => `week ${i + 1} ${pct(w.accuracy)}`).join(", ")}`;
}

export function AccuracyBars({ bySound }: { readonly bySound: Readonly<Record<string, WeeklyAccuracy[]>> }) {
  const rows = Object.entries(bySound).sort(([, a], [, b]) => (a.at(-1)?.accuracy ?? 0) - (b.at(-1)?.accuracy ?? 0));
  if (rows.length === 0) return <p className="text-lg">Play a game to see progress here.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {rows.map(([sound, weeks]) => (
        <li key={sound} aria-label={describeRow(sound, weeks)} className="flex items-end gap-3">
          <span className="w-10 text-2xl font-extrabold">{sound}</span>
          <div className="flex h-20 flex-1 items-end gap-2" aria-hidden>
            {weeks.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-sm font-semibold">{pct(w.accuracy)}</span>
                <div className="w-full rounded-t-lg bg-teal" style={{ height: `${Math.max(6, w.accuracy * 56)}px` }} />
              </div>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
