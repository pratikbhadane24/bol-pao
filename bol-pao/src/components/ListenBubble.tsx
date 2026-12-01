"use client";

export type BubbleState = "idle" | "speaking" | "listening" | "thinking";

const LABEL: Readonly<Record<BubbleState, string>> = {
  idle: "Tap to start",
  speaking: "Bol Pao is talking",
  listening: "Listening — speak now",
  thinking: "Thinking",
};

interface ListenBubbleProps {
  readonly state: BubbleState;
  readonly onTap?: () => void;
  readonly label?: string;
}

/** The big round voice button. The one loud element on every voice screen. */
export function ListenBubble({ state, onTap, label }: ListenBubbleProps) {
  const tone =
    state === "listening" ? "bg-teal text-white listening-ring" : state === "speaking" ? "bg-marigold text-ink" : "bg-white text-teal";
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={onTap}
        disabled={!onTap || state !== "idle"}
        aria-label={label ?? LABEL[state]}
        className={`grid size-36 place-items-center rounded-full border-4 border-teal text-5xl shadow-[0_10px_0_0_#0b5f5e] transition active:translate-y-1 active:shadow-[0_6px_0_0_#0b5f5e] disabled:cursor-default ${tone}`}
      >
        <span aria-hidden>{state === "speaking" ? "🔊" : state === "thinking" ? "⏳" : "🎙️"}</span>
      </button>
      <p role="status" aria-live="polite" className="text-lg font-semibold">
        {label ?? LABEL[state]}
      </p>
    </div>
  );
}
