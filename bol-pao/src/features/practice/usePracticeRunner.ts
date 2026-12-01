"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { openBrowserMic } from "@/audio/browserMic";
import { type ListenMode, type VoiceTurn, runListen } from "@/audio/listen";
import { getPack } from "@/content";
import type { PracticeItem } from "@/content/types";
import type { AttemptResult } from "@/domain/scoring";
import { useSpeak } from "@/hooks/useSpeak";
import { apiPost, apiPostForm } from "@/lib/client-api";
import type { Profile, Session } from "@/server/db/types";
import type { CardState } from "./PracticeCard";
import { type RunItemDeps, runItem } from "./runItem";

export type RunMode = "screening" | "practice" | "stroke";

/** Wires runItem to the browser (mic, TTS) and the API, and exposes skip/stop controls. */
export function usePracticeRunner(profile: Profile, mode: RunMode) {
  const pack = getPack(profile.lang);
  const { speak } = useSpeak(profile.lang);
  const [card, setCard] = useState<CardState>("idle");
  const skipping = useRef(false);
  const stopped = useRef(false);
  const session = useRef<Session | null>(null);
  const gone = useRef(false);
  const listenMode: ListenMode = profile.kind === "stroke" ? "stroke" : "child";

  const say = useCallback(async (text: string, pace?: number) => {
    if (gone.current) return;
    await speak(text, pace);
  }, [speak]);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stopped.current = true;
      skipping.current = true;
    };
  }, []);

  const deps = useMemo<RunItemDeps>(() => ({
    speak: async (text, pace) => {
      if (skipping.current || gone.current) return;
      setCard("speaking");
      await speak(text, pace);
      setCard("idle");
    },
    listen: async ({ checkNoise }): Promise<VoiceTurn> => {
      if (skipping.current || gone.current) return { kind: "silence" };
      setCard("listening");
      const turn = await runListen({ openMic: openBrowserMic, mode: listenMode, checkNoise });
      setCard("idle");
      return skipping.current ? { kind: "silence" } : turn;
    },
    submitAttempt: async (blob, item) => {
      setCard("processing");
      const out = await apiPostForm<{ result: AttemptResult; serviceIssue: boolean }>(
        "/api/attempts",
        { profileId: profile.id, sessionId: session.current?.id ?? "", itemId: item.id, level: item.level },
        blob,
      );
      setCard("idle");
      return out;
    },
    getTip: async (item, result) =>
      (await apiPost<{ tip: string }>("/api/coach", { itemTarget: item.target, heard: result.heard, sound: result.sound ?? item.sounds[0], lang: profile.lang })).tip,
  }), [speak, listenMode, profile]);


  const begin = useCallback(async () => {
    stopped.current = false;
    session.current = await apiPost<Session>("/api/sessions", { profileId: profile.id, type: mode });
    return session.current;
  }, [profile.id, mode]);

  const play = useCallback(async (item: PracticeItem) => {
    skipping.current = false;
    const result = await runItem(deps, item, { profile, pack, mode });
    skipping.current = false;
    return result;
  }, [deps, profile, pack, mode]);

  const end = useCallback(async () => {
    const current = session.current;
    session.current = null;
    if (current) await apiPost<Session>(`/api/sessions/${current.id}/end`, {});
  }, []);

  return {
    card,
    pack,
    speak: say,
    begin,
    play,
    end,
    sessionId: () => session.current?.id ?? null,
    isStopped: () => stopped.current,
    skip: () => { skipping.current = true; },
    stop: () => { stopped.current = true; skipping.current = true; },
  };
}
