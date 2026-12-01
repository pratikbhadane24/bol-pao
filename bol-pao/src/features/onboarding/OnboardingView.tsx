"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ListenBubble, type BubbleState } from "@/components/ListenBubble";
import { fillLine, getPack } from "@/content";
import type { IntentName, LangCode } from "@/content/types";
import { useConversation } from "@/hooks/useConversation";
import { apiPost } from "@/lib/client-api";
import type { Profile } from "@/server/db/types";
import { type OnboardKind, type OnboardState, advance, initialState, promptFor } from "./flow";

const MAX_VOICE_RETRIES = 2;
const YES_NO_STEPS = new Set(["consent", "confirm", "respondsToName", "lostWords", "hearing", "swallowing"]);

export function OnboardingView({ kind, lang }: { readonly kind: OnboardKind; readonly lang: LangCode }) {
  const pack = getPack(lang);
  const router = useRouter();
  const { ask, speak } = useConversation(lang);
  const [state, setState] = useState<OnboardState>(() => initialState(kind));
  const [started, setStarted] = useState(false);
  const [bubble, setBubble] = useState<BubbleState>("idle");
  const [manual, setManual] = useState(false);
  const [typed, setTyped] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const busy = useRef(false);
  const version = useRef(0);
  const [tick, setTick] = useState(0);

  const line = fillLine(pack.lines[promptFor(state)], { name: state.name ?? "", age: String(state.ageYears ?? "") });

  const submit = useCallback((intent: IntentName | null, transcript: string) => {
    version.current += 1;
    setManual(false);
    setTyped("");
    setState((s) => advance(s, { intent, transcript }));
  }, []);

  const finish = useCallback(async (s: OnboardState) => {
    if (s.step === "declined") {
      await speak(pack.lines.consentDeclined);
      router.push("/");
      return;
    }
    const profile = await apiPost<Profile>("/api/profiles", { kind: s.kind, name: s.name, ageYears: s.ageYears, lang, flags: s.flags });
    await speak(pack.lines.onboardDone);
    router.push(`/p/${profile.id}`);
  }, [lang, pack, router, speak]);

  useEffect(() => {
    if (!started || manual || busy.current) return;
    busy.current = true;
    const run = async () => {
      if (state.step === "done" || state.step === "declined") return finish(state);
      setBubble("speaking");
      const asked = version.current;
      const heard = await ask(state.retries === 0 && state.step === "consent" ? `${pack.lines.greeting} ${line}` : line);
      setBubble("idle");
      if (version.current !== asked) return;
      if (heard.kind === "heard") return submit(heard.intent, heard.transcript);
      const problem =
        heard.kind === "denied" ? pack.lines.micDenied : heard.kind === "service" ? pack.lines.serviceError : heard.kind === "noisy" ? pack.lines.tooNoisy : null;
      if (problem) {
        setNotice(problem);
        await speak(problem);
      }
      if (heard.kind === "silence" && state.retries < MAX_VOICE_RETRIES) return setState((s) => ({ ...s, retries: s.retries + 1 }));
      setManual(true);
    };
    run()
      .catch(() => {
        setNotice("Something went wrong. Tap the bubble to try again.");
        setManual(true);
      })
      .finally(() => {
        busy.current = false;
        setTick((t) => t + 1);
      });
  }, [started, manual, state, ask, line, pack, submit, finish, speak, tick]);

  const askedYesNo = YES_NO_STEPS.has(state.step);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <p className="pt-6 text-3xl font-bold leading-tight">{started ? line : "Let's set things up by talking. It takes one minute."}</p>
      {notice && <p className="rounded-2xl bg-marigold-soft p-4 text-lg">{notice}</p>}
      <div className="flex flex-1 items-center justify-center">
        <ListenBubble
          state={bubble}
          onTap={!started ? () => setStarted(true) : manual ? () => setManual(false) : undefined}
          label={!started ? "Tap and start talking" : manual ? "Tap to speak again" : undefined}
        />
      </div>
      {started && (
        <div className="flex flex-col gap-3">
          {askedYesNo ? (
            <div className="flex gap-3">
              <button type="button" onClick={() => submit("yes", "yes")} className="flex-1 rounded-2xl bg-teal py-4 text-xl font-bold text-white">Yes</button>
              <button type="button" onClick={() => submit("no", "no")} className="flex-1 rounded-2xl bg-white py-4 text-xl font-bold">No</button>
            </div>
          ) : (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) submit(null, typed); }}>
              <label className="sr-only" htmlFor="typed">Type your answer</label>
              <input id="typed" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type here, e.g. Aarav, 3" className="min-w-0 flex-1 rounded-2xl border-2 border-teal-soft bg-white px-4 py-3 text-lg" />
              <button type="submit" className="rounded-2xl bg-teal px-5 text-lg font-bold text-white">Next</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
