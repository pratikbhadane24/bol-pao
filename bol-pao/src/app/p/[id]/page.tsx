"use client";

import Link from "next/link";
import { use } from "react";
import { HubView } from "@/features/practice/HubView";
import { useProfile } from "@/features/practice/useProfile";

export default function ProfileHubPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile, screening, error } = useProfile(use(params).id);
  if (error) return <p className="text-lg">{error} <Link href="/" className="underline">Home</Link></p>;
  if (!profile) return <p className="text-lg opacity-70">Loading…</p>;
  return <HubView profile={profile} screening={screening} />;
}
