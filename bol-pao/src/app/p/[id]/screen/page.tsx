"use client";

import { use } from "react";
import { ScreeningView } from "@/features/practice/ScreeningView";
import { useProfile } from "@/features/practice/useProfile";

export default function ScreenPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile, error } = useProfile(use(params).id);
  if (error) return <p className="text-lg">{error}</p>;
  if (!profile) return <p className="text-lg opacity-70">Loading…</p>;
  return <ScreeningView profile={profile} />;
}
