"use client";

import Link from "next/link";
import { useState } from "react";
import { ListenBubble } from "@/components/ListenBubble";
import { fillLine } from "@/content";
import type { Level, PracticeItem } from "@/content/types";
import { nextLevel, updateStreak } from "@/domain/progression";
import type { Profile } from "@/server/db/types";
import { PracticeCard } from "./PracticeCard";
import { StarBurst } from "./StarBurst";
import { GAME_LENGTH, pickItems } from "./pickItems";
import { MicDeniedError } from "./runItem";
import { usePracticeRunner } from "./usePracticeRunner";

type Phase = "ready" | "running" | "mic" | "done" | "error";

export function GameView({ profile, weakSounds }: { readonly profile: Profile; readonly weakSounds: readonly string[] }) {
  const mode = profile.kind === "stroke" ? "stroke" : "practice";
  const runner = usePracticeRunner(profile, mode);
  const [phase, setPhase] = useState<Phase>("ready");
  const [item, setItem] = useState<PracticeItem | null>(null);
  const [stars, setStars] = useState(0);
  const [round, setRound] = useState(0);

  const start = async () => {
    setPhase("running");
    setStars(0);
    setRound(0);
    try {
      await runner.begin();
      let level: Level = "word";
      let streak = 0;
      let won = 0;
      const used: string[] = [];
      for (let i = 0; i < GAME_LENGTH && !runner.isStopped(); i++) {
        const [next] = pickItems(runner.pack, weakSounds, level, profile.kind, 1, used);
        if (!next) break;
        used.push(next.id);
        setItem(next);
        setRound(i + 1);
        const result = await runner.play(next);
        if (!result) continue;
        if (result.outcome === "correct") setStars((won += 1));
        streak = updateStreak(streak, result.outcome);
        const levelled = nextLevel(level, streak);
        if (levelled !== level && profile.kind === "child") {
          level = levelled;
          streak = 0;
          await runner.speak(runner.pack.lines.levelUp);
        }
      }
      await runner.end();
      setPhase("done");
      await runner.speak(runner.isStopped() ? runner.pack.lines.cryingPause : fillLine(runner.pack.lines.gameDone, { stars: String(won) }));
    } catch (err) {
      await runner.end().catch(() => undefined);
      if (err instanceof MicDeniedError) {
        setPhase("mic");
        await runner.speak(runner.pack.lines.micDenied);
        return;
      }
      setPhase("error");
    }
  };

  if (phase === "ready") {
    return (
      <div className="flex flex-1 flex-col gap-8">
        <p className="pt-6 text-3xl font-bold leading-tight">
          {profile.kind === "child" ? `Picture game for ${profile.name}. Eight pictures, about ten minutes.` : `Word practice for ${profile.name}. Name each picture, or finish the song.`}
        </p>
        <div className="flex flex-1 items-center justify-center">
          <ListenBubble state="idle" onTap={start} label="Start today's game" />
        </div>
      </div>
    );
  }

  if (phase === "mic") {
    return (
      <div className="flex flex-col gap-6 pt-6">
        <p className="text-2xl font-semibold">{runner.pack.lines.micDenied}</p>
        <p className="text-lg">Allow the microphone in your browser settings, then try again.</p>
        <button type="button" onClick={start} className="rounded-2xl bg-teal py-4 text-xl font-bold text-white">Try again</button>
      </div>
    );
  }

  if (phase === "error") return <p className="pt-6 text-xl">The game stopped because the connection dropped. <button type="button" className="underline" onClick={start}>Play again</button></p>;

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-lg">{phase === "done" ? "All done" : `Picture ${round} of ${GAME_LENGTH}`}</p>
        {phase === "running" && <button type="button" onClick={runner.stop} className="rounded-2xl bg-white px-4 py-2 font-bold">Stop for today</button>}
      </div>
      <StarBurst stars={stars} />
      {phase === "running" && item && (
        <PracticeCard item={item} state={runner.card} showWord={profile.kind === "child"} onSkip={runner.skip} onRepeat={() => void runner.speak(item.cue ?? fillLine(runner.pack.lines.whatIsThis, { name: profile.name }))} />
      )}
      {phase === "done" && (
        <div className="flex flex-col gap-3">
          <p className="text-2xl font-bold">{stars} {stars === 1 ? "star" : "stars"} today.</p>
          <Link href={`/p/${profile.id}/progress`} className="rounded-2xl bg-teal py-4 text-center text-xl font-bold text-white">See progress</Link>
          <Link href={`/p/${profile.id}`} className="text-center text-lg underline">Back</Link>
        </div>
      )}
    </div>
  );
}
