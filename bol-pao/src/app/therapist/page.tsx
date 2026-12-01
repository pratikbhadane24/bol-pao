"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { StatusColour } from "@/features/therapist/status";
import { apiGet } from "@/lib/client-api";
import type { Profile, Screening } from "@/server/db/types";

interface FamilyRow {
  readonly profile: Profile;
  readonly latest: Screening | null;
  readonly lastSessionAt: string | null;
  readonly colour: StatusColour;
}

const DOT: Readonly<Record<StatusColour, string>> = { red: "bg-coral", amber: "bg-marigold", green: "bg-leaf", grey: "bg-slate-300" };
const MEANING: Readonly<Record<StatusColour, string>> = {
  red: "Needs you now",
  amber: "Check in",
  green: "On track",
  grey: "No speech check yet",
};

export default function TherapistPage() {
  const [rows, setRows] = useState<FamilyRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<FamilyRow[]>("/api/therapist/families").then(setRows).catch(() => setError("Couldn't load families. Reload to try again."));
  }, []);

  return (
    <div className="flex flex-col gap-6 pt-4">
      <h1 className="text-4xl font-extrabold">Your families</h1>
      {error && <p className="text-coral">{error}</p>}
      {rows === null && !error && <p className="opacity-70">Loading…</p>}
      {rows?.length === 0 && <p className="text-lg">No families yet. They appear here after a parent sets up Bol Pao.</p>}
      <ul className="flex flex-col gap-3">
        {rows?.map((r) => (
          <li key={r.profile.id}>
            <Link href={`/therapist/${r.profile.id}`} data-colour={r.colour} className="flex items-center gap-4 rounded-3xl bg-white p-4">
              <span className={`size-5 shrink-0 rounded-full ${DOT[r.colour]}`} aria-hidden />
              <span className="flex flex-col">
                <span className="text-xl font-bold">{r.profile.name}</span>
                <span className="opacity-80">{MEANING[r.colour]}{r.profile.flags.length > 0 ? ` · ${r.profile.flags.join(", ").replaceAll("_", " ")}` : ""}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/" className="text-center text-lg underline">Family view</Link>
    </div>
  );
}
