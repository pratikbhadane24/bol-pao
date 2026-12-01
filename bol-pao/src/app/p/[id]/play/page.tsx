"use client";

import { use } from "react";
import { GameView } from "@/features/practice/GameView";
import { useProfile } from "@/features/practice/useProfile";

export default function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile, screening, error } = useProfile(use(params).id);
  if (error) return <p className="text-lg">{error}</p>;
  if (!profile) return <p className="text-lg opacity-70">Loading…</p>;
  return <GameView profile={profile} weakSounds={screening?.weakSounds ?? []} />;
}
