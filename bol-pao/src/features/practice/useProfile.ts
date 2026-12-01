"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/client-api";
import type { Profile, Screening } from "@/server/db/types";

export function useProfile(id: string) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [screening, setScreening] = useState<Screening | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([apiGet<Profile>(`/api/profiles/${id}`), apiGet<{ screening: Screening | null }>(`/api/profiles/${id}/screening`)])
      .then(([p, s]) => {
        setProfile(p);
        setScreening(s.screening);
      })
      .catch(() => setError("We couldn't find this person. Go back and pick again."));
  }, [id]);

  return { profile, screening, error };
}
