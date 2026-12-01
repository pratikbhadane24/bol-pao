"use client";

import Link from "next/link";
import { useState } from "react";
import { ListenBubble } from "@/components/ListenBubble";
import { fillLine } from "@/content";
import type { PracticeItem } from "@/content/types";
import { ApiError, apiPost } from "@/lib/client-api";
import type { Profile, Screening } from "@/server/db/types";
import { PracticeCard } from "./PracticeCard";
import { screeningMessage } from "./pickItems";
import { MicDeniedError } from "./runItem";
import { usePracticeRunner } from "./usePracticeRunner";

type Phase = "ready" | "running" | "mic" | "done" | "incomplete" | "error";

export function ScreeningView({ profile }: { readonly profile: Profile }) {
  const runner = usePracticeRunner(profile, "screening");
  const [phase, setPhase] = useState<Phase>("ready");
  const [item, setItem] = useState<PracticeItem | null>(null);
  const [result, setResult] = useState<{ screening: Screening; message: string } | null>(null);

  const start = async () => {
    setPhase("running");
    try {
      const session = await runner.begin();
      for (const next of runner.pack.screeningItems) {
        if (runner.isStopped()) break;
        setItem(next);
        await runner.play(next);
      }
      await runner.end();
      const screening = await apiPost<Screening>("/api/screenings", { profileId: profile.id, sessionId: session.id });
      const message = screeningMessage(runner.pack, profile.name, screening);
      setResult({ screening, message });
      setPhase("done");
      await runner.speak(message);
    } catch (err) {
      await runner.end().catch(() => undefined);
      if (err instanceof MicDeniedError) {
        setPhase("mic");
        await runner.speak(runner.pack.lines.micDenied);
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setPhase("incomplete");
        await runner.speak(runner.pack.lines.screeningIncomplete);
        return;
      }
      setPhase("error");
    }
  };

  if (phase === "ready") {
    return (
      <div className="flex flex-1 flex-col gap-8">
        <p className="pt-6 text-3xl font-bold leading-tight">Ten pictures. Ask {profile.name} to say what each one is. It takes about two minutes.</p>
        <div className="flex flex-1 items-center justify-center">
          <ListenBubble state="idle" onTap={start} label="Start the speech check" />
        </div>
      </div>
    );
  }

  if (phase === "incomplete") {
    return (
      <div className="flex flex-col gap-6 pt-6">
        <p className="text-2xl font-semibold">{runner.pack.lines.screeningIncomplete}</p>
        <Link href={`/p/${profile.id}`} className="rounded-2xl bg-teal py-4 text-center text-xl font-bold text-white">Back</Link>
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

  if (phase === "error") {
    return <p className="pt-6 text-xl">The check stopped because the connection dropped. <button type="button" className="underline" onClick={start}>Start again</button></p>;
  }

  if (phase === "done" && result) {
    const pending = result.screening.result === "on_track" && !result.screening.reviewedAt;
    return (
      <div className="flex flex-1 flex-col gap-6 pt-6">
        <h1 className="text-3xl font-extrabold">Speech check done</h1>
        <p className="rounded-3xl bg-white p-6 text-2xl font-semibold">{result.message}</p>
        {pending && <p className="text-lg">On track — your therapist will confirm.</p>}
        <Link href={`/p/${profile.id}/play`} className="rounded-2xl bg-teal py-4 text-center text-xl font-bold text-white">Play today&apos;s game</Link>
        <Link href={`/p/${profile.id}`} className="text-center text-lg underline">Back</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <p className="text-lg">Picture {item ? runner.pack.screeningItems.indexOf(item) + 1 : 1} of {runner.pack.screeningItems.length}</p>
      {item && <PracticeCard item={item} state={runner.card} showWord={false} onSkip={runner.skip} onRepeat={() => void runner.speak(item.cue ?? fillLine(runner.pack.lines.whatIsThis, { name: profile.name }))} />}
    </div>
  );
}
