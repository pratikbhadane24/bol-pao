"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ListenBubble, type BubbleState } from "@/components/ListenBubble";
import { fillLine, getPack, otherLang } from "@/content";
import { useConversation } from "@/hooks/useConversation";
import { apiDelete, apiPatch, demoRefusal } from "@/lib/client-api";
import type { Profile, Screening } from "@/server/db/types";

const RESULT_TEXT = { on_track: "On track", practise: "Practise daily", specialist: "See a specialist" } as const;

export function HubView({ profile, screening }: { readonly profile: Profile; readonly screening: Screening | null }) {
  const pack = getPack(profile.lang);
  const router = useRouter();
  const { ask, speak } = useConversation(profile.lang);
  const [bubble, setBubble] = useState<BubbleState>("idle");
  const [notice, setNotice] = useState<string | null>(null);

  const deleteAll = async () => {
    const confirm = await ask(fillLine(pack.lines.confirmDelete, { name: profile.name }));
    if (confirm.kind !== "heard" || confirm.intent !== "yes") return;
    await apiDelete(`/api/profiles/${profile.id}`);
    await speak(pack.lines.dataDeleted);
    router.push("/");
  };

  const switchLanguage = async () => {
    await apiPatch(`/api/profiles/${profile.id}`, { lang: otherLang(profile.lang) });
    window.location.reload();
  };

  const deleteByButton = async () => {
    if (!window.confirm(`Delete everything for ${profile.name}? This cannot be undone.`)) return;
    try {
      await apiDelete(`/api/profiles/${profile.id}`);
      router.push("/");
    } catch (err) {
      setNotice(demoRefusal(err) ?? "Couldn't delete right now. Check your connection and try again.");
    }
  };

  const command = async () => {
    setBubble("listening");
    setNotice(null);
    try {
      const heard = await ask(pack.lines.hubPrompt);
      if (heard.kind === "denied") {
        setNotice(pack.lines.micDenied);
        return void speak(pack.lines.micDenied);
      }
      if (heard.kind !== "heard") return setNotice("I didn't catch that. Tap and try again, or use the buttons.");
      if (heard.intent === "play") return router.push(`/p/${profile.id}/play`);
      if (heard.intent === "show_progress") return router.push(`/p/${profile.id}/progress`);
      if (heard.intent === "switch_language") return await switchLanguage();
      if (heard.intent === "delete_data") return await deleteAll();
      setNotice("Try saying: play, show progress, or delete my data.");
    } catch (err) {
      setNotice(demoRefusal(err) ?? pack.lines.serviceError);
    } finally {
      setBubble("idle");
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="flex items-center gap-4 pt-4">
        <span className="grid size-16 place-items-center rounded-full bg-marigold text-3xl font-extrabold">{profile.name[0]}</span>
        <div>
          <h1 className="text-4xl font-extrabold">{profile.name}</h1>
          {screening && <p className="text-lg">Last check: {RESULT_TEXT[screening.result]}</p>}
        </div>
      </header>
      {screening?.therapistNote && (
        <p className="rounded-2xl bg-white p-4 text-lg"><strong>From your therapist:</strong> {screening.therapistNote}</p>
      )}
      {notice && <p className="rounded-2xl bg-marigold-soft p-4 text-lg">{notice}</p>}
      <nav className="flex flex-col gap-3">
        <Link href={`/p/${profile.id}/play`} className="rounded-2xl bg-teal py-4 text-center text-xl font-bold text-white">Play today&apos;s game</Link>
        {profile.kind === "child" && (
          <Link href={`/p/${profile.id}/screen`} className="rounded-2xl bg-teal-soft py-4 text-center text-xl font-bold text-teal">Speech check (2 minutes)</Link>
        )}
        <Link href={`/p/${profile.id}/progress`} className="rounded-2xl bg-white py-4 text-center text-xl font-bold">Progress</Link>
      </nav>
      <div className="mt-auto flex flex-col items-center gap-2 pb-4">
        <ListenBubble state={bubble} onTap={command} label={bubble === "idle" ? "Tap and tell me what to do" : undefined} />
        <Link href="/" className="pt-2 text-lg underline">Switch person</Link>
        <button type="button" onClick={deleteByButton} className="text-base text-coral underline">
          Delete all of {profile.name}&apos;s data
        </button>
      </div>
    </div>
  );
}
