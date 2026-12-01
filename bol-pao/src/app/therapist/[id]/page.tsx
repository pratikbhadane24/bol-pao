"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/client-api";
import type { Attempt, Profile, Screening } from "@/server/db/types";

interface Detail {
  readonly profile: Profile;
  readonly screening: Screening | null;
  readonly flagged: (Attempt & { url: string })[];
  readonly totalAttempts: number;
}

export default function TherapistFamilyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(() => {
    apiGet<Detail>(`/api/therapist/families/${id}`).then(setDetail).catch(() => setStatus("Couldn't load this family."));
  }, [id]);
  useEffect(load, [load]);

  const summarise = async () => {
    setSummary("Writing summary…");
    try {
      setSummary((await apiPost<{ summary: string }>("/api/therapist/summary", { profileId: id })).summary);
    } catch {
      setSummary("Summary unavailable right now. Try again in a minute.");
    }
  };

  const review = async () => {
    if (!detail?.screening) return;
    await apiPost(`/api/screenings/${detail.screening.id}/review`, { note });
    setStatus("Marked reviewed. The family will see your note.");
    load();
  };

  if (!detail) return <p className="pt-4 text-lg">{status ?? "Loading…"}</p>;
  const { profile, screening, flagged } = detail;

  return (
    <div className="flex flex-col gap-6 pt-4">
      <h1 className="text-4xl font-extrabold">{profile.name}</h1>
      <p className="text-lg">{profile.kind === "child" ? `Child, ${profile.ageYears ?? "?"} years` : "Stroke survivor"} · {detail.totalAttempts} attempts</p>
      {profile.flags.length > 0 && <p className="rounded-2xl bg-coral/10 p-4 font-semibold text-coral">Red flags: {profile.flags.join(", ").replaceAll("_", " ")}</p>}

      <section className="flex flex-col gap-3 rounded-3xl bg-white p-5">
        <h2 className="text-2xl font-bold">Latest speech check</h2>
        {screening ? (
          <>
            <p className="text-lg">Result: <strong>{screening.result.replace("_", " ")}</strong> · accuracy {Math.round(screening.accuracy * 100)}% · weak sounds {screening.weakSounds.join(", ") || "none"}</p>
            {screening.reviewedAt ? (
              <p>Reviewed. Your note: {screening.therapistNote || "—"}</p>
            ) : (
              <div className="flex flex-col gap-2">
                <label htmlFor="note" className="font-semibold">Note for the family</label>
                <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="rounded-2xl border-2 border-teal-soft p-3" />
                <button type="button" onClick={review} className="rounded-2xl bg-teal py-3 text-lg font-bold text-white">Mark reviewed</button>
              </div>
            )}
          </>
        ) : (
          <p>No speech check yet.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">AI summary</h2>
        <button type="button" onClick={summarise} className="rounded-2xl bg-teal-soft py-3 text-lg font-bold text-teal">Summarise recent practice</button>
        {summary && <p className="whitespace-pre-line rounded-2xl bg-white p-4">{summary}</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">Recordings to listen to</h2>
        {flagged.length === 0 && <p>No flagged recordings.</p>}
        <ul className="flex flex-col gap-3">
          {flagged.map((a) => (
            <li key={a.id} className="rounded-2xl bg-white p-4">
              <p className="font-semibold">{a.itemId.replace(/^\w-/, "")} — heard “{a.heard}” ({a.outcome}{a.sound ? `, ${a.sound}` : ""})</p>
              <audio controls preload="none" src={a.url} className="mt-2 w-full" aria-label={`Recording of ${a.heard}`} />
            </li>
          ))}
        </ul>
      </section>
      {status && <p role="status">{status}</p>}
      <Link href="/therapist" className="text-center text-lg underline">All families</Link>
    </div>
  );
}
