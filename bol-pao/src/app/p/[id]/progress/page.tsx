"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { getPack } from "@/content";
import { AccuracyBars } from "@/features/progress/AccuracyBars";
import { BeforeAfter, type BeforeAfterItem } from "@/features/progress/BeforeAfter";
import { useProfile } from "@/features/practice/useProfile";
import { findItem } from "@/server/items";
import { apiGet } from "@/lib/client-api";
import type { Progress } from "@/server/db/types";

export default function ProgressPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { profile, error } = useProfile(id);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<Progress>(`/api/profiles/${id}/progress`).then(setProgress).catch(() => setLoadError("Couldn't load progress. Reload to try again."));
  }, [id]);

  if (error || loadError) return <p className="text-lg">{error ?? loadError}</p>;
  if (!profile || !progress) return <p className="text-lg opacity-70">Loading…</p>;

  const pairs: BeforeAfterItem[] = progress.firstAndLatest.map((p) => ({
    ...p,
    label: findItem(profile.lang, p.itemId)?.target ?? getPack(profile.lang).label,
  }));

  return (
    <div className="flex flex-col gap-8 pt-4">
      <h1 className="text-4xl font-extrabold">{profile.name}&apos;s progress</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">Sounds, week by week</h2>
        <AccuracyBars bySound={progress.bySound} />
      </section>
      {pairs.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">Hear the difference</h2>
          <BeforeAfter items={pairs} />
        </section>
      )}
      <Link href={`/p/${profile.id}`} className="text-center text-lg underline">Back</Link>
    </div>
  );
}
