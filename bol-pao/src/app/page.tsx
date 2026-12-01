"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VoiceKeyBanner } from "@/components/VoiceKeyBanner";
import { ACTIVE_LANGS, getPack, parseLang } from "@/content";
import type { LangCode } from "@/content/types";
import { apiGet } from "@/lib/client-api";
import type { Profile } from "@/server/db/types";

const LANG_KEY = "bolpao.lang";

export default function HomePage() {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<LangCode>("en-IN");

  useEffect(() => {
    try {
      setLang(parseLang(localStorage.getItem(LANG_KEY)));
    } catch {
      // Storage blocked (private mode): stay on English.
    }
  }, []);

  const chooseLang = (code: LangCode) => {
    setLang(code);
    try {
      localStorage.setItem(LANG_KEY, code);
    } catch {
      // Storage blocked: the choice still applies for this visit.
    }
  };

  useEffect(() => {
    apiGet<Profile[]>("/api/profiles")
      .then(setProfiles)
      .catch(() => setError("Couldn't load your family list. Check your connection and reload."));
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <header className="pt-4">
        <h1 className="text-5xl font-extrabold leading-none text-teal">Bol Pao</h1>
        <p className="mt-2 text-xl">Ten minutes of talking practice a day, at home.</p>
      </header>

      <VoiceKeyBanner />

      <section aria-labelledby="who" className="flex flex-col gap-3">
        <h2 id="who" className="text-2xl font-bold">Who is practising today?</h2>
        {error && <p className="rounded-2xl bg-coral/10 p-4 text-coral">{error}</p>}
        {profiles === null && !error && <p className="text-lg opacity-70">Loading…</p>}
        {profiles?.length === 0 && <p className="text-lg">Nobody yet. Add your child or a family member below.</p>}
        <ul className="flex flex-col gap-3">
          {profiles?.map((p) => (
            <li key={p.id}>
              <Link href={`/p/${p.id}`} className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-[0_4px_0_0_#d8ecea]">
                <span className="grid size-14 place-items-center rounded-full bg-marigold text-2xl font-extrabold">{p.name[0]}</span>
                <span className="flex flex-col">
                  <span className="text-2xl font-bold">{p.name}</span>
                  <span className="opacity-70">{p.kind === "child" ? "Speech practice" : "Word finding practice"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-auto flex flex-col gap-3">
        <div role="group" aria-label="Language for a new family" className="flex gap-2">
          {ACTIVE_LANGS.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => chooseLang(code)}
              className={`flex-1 rounded-2xl py-3 text-xl font-bold ${lang === code ? "bg-ink text-white" : "bg-white"}`}
            >
              {getPack(code).label}
            </button>
          ))}
        </div>
        <Link href={`/onboard?kind=child&lang=${lang}`} className="rounded-2xl bg-teal py-4 text-center text-xl font-bold text-white">
          Add a child
        </Link>
        <Link href={`/onboard?kind=stroke&lang=${lang}`} className="rounded-2xl bg-teal-soft py-4 text-center text-xl font-bold text-teal">
          Add someone recovering from a stroke
        </Link>
        <Link href="/therapist" className="py-2 text-center text-lg underline">
          I&apos;m a therapist
        </Link>
      </section>
    </div>
  );
}
