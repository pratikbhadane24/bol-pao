"use client";

import { AnimatedEmoji } from "@/components/AnimatedEmoji";
import type { PracticeItem } from "@/content/types";

export type CardState = "idle" | "speaking" | "listening" | "processing";

const STATE_LABEL: Readonly<Record<CardState, string>> = {
  idle: "Ready",
  speaking: "Bol Pao is talking…",
  listening: "Listening… say it now",
  processing: "Checking…",
};

interface PracticeCardProps {
  readonly item: PracticeItem;
  readonly state: CardState;
  readonly showWord: boolean;
  readonly onSkip: () => void;
  readonly onRepeat: () => void;
}

export function PracticeCard({ item, state, showWord, onSkip, onRepeat }: PracticeCardProps) {
  const ring = state === "listening" ? "bg-teal-soft listening-ring" : state === "speaking" ? "bg-marigold-soft" : "bg-white";
  return (
    <section className="flex flex-col items-center gap-6">
      <div className={`rounded-full border-4 border-teal p-6 transition ${ring}`}>
        <AnimatedEmoji code={item.image} label={item.target} size={180} />
      </div>
      {showWord && <p className="text-5xl font-extrabold">{item.target}</p>}
      <p role="status" aria-live="polite" className="text-xl font-semibold">
        {STATE_LABEL[state]}
      </p>
      <div className="flex w-full gap-3">
        <button type="button" onClick={onRepeat} className="flex-1 rounded-2xl bg-teal-soft py-4 text-lg font-bold text-teal">
          Repeat
        </button>
        <button type="button" onClick={onSkip} className="flex-1 rounded-2xl bg-white py-4 text-lg font-bold">
          Skip
        </button>
      </div>
    </section>
  );
}
