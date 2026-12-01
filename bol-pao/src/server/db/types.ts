import type { LangCode, Level } from "@/content/types";
import type { RedFlag } from "@/domain/flags";
import type { Outcome } from "@/domain/scoring";
import type { ScreeningResult } from "@/domain/screening";

export type ProfileKind = "child" | "stroke";
export type SessionType = "screening" | "practice" | "stroke";

export interface Profile {
  readonly id: string;
  readonly kind: ProfileKind;
  readonly name: string;
  readonly ageYears: number | null;
  readonly lang: LangCode;
  readonly consentAt: string;
  readonly flags: RedFlag[];
  readonly createdAt: string;
}

export interface Session {
  readonly id: string;
  readonly profileId: string;
  readonly type: SessionType;
  readonly startedAt: string;
  readonly endedAt: string | null;
}

export interface Attempt {
  readonly id: string;
  readonly profileId: string;
  readonly sessionId: string;
  readonly itemId: string;
  readonly level: Level;
  readonly outcome: Outcome;
  readonly sound: string | null;
  readonly heard: string;
  readonly audioPath: string | null;
  readonly createdAt: string;
}

export interface Screening {
  readonly id: string;
  readonly profileId: string;
  readonly result: ScreeningResult;
  readonly accuracy: number;
  readonly weakSounds: string[];
  readonly reviewedAt: string | null;
  readonly therapistNote: string | null;
  readonly createdAt: string;
}

export interface WeeklyAccuracy {
  readonly week: string;
  readonly accuracy: number;
}

export interface Progress {
  readonly bySound: Record<string, WeeklyAccuracy[]>;
  readonly firstAndLatest: { itemId: string; first: string; latest: string }[];
}

type Row = Record<string, unknown>;

// Postgres returns timestamptz as Date; the API speaks ISO strings.
export const iso = (v: unknown): string => (v instanceof Date ? v.toISOString() : (v as string));
const isoOrNull = (v: unknown): string | null => (v === null || v === undefined ? null : iso(v));

export const toProfile = (r: Row): Profile => ({
  id: r.id as string,
  kind: r.kind as ProfileKind,
  name: r.name as string,
  ageYears: r.age_years === null ? null : Number(r.age_years),
  lang: r.lang as LangCode,
  consentAt: iso(r.consent_at),
  flags: (r.flags as RedFlag[]) ?? [],
  createdAt: iso(r.created_at),
});

export const toSession = (r: Row): Session => ({
  id: r.id as string,
  profileId: r.profile_id as string,
  type: r.type as SessionType,
  startedAt: iso(r.started_at),
  endedAt: isoOrNull(r.ended_at),
});

export const toAttempt = (r: Row): Attempt => ({
  id: r.id as string,
  profileId: r.profile_id as string,
  sessionId: r.session_id as string,
  itemId: r.item_id as string,
  level: r.level as Level,
  outcome: r.outcome as Outcome,
  sound: (r.sound as string | null) ?? null,
  heard: (r.heard as string) ?? "",
  audioPath: (r.audio_path as string | null) ?? null,
  createdAt: iso(r.created_at),
});

export const toScreening = (r: Row): Screening => ({
  id: r.id as string,
  profileId: r.profile_id as string,
  result: r.result as ScreeningResult,
  accuracy: Number(r.accuracy),
  weakSounds: (r.weak_sounds as string[]) ?? [],
  reviewedAt: isoOrNull(r.reviewed_at),
  therapistNote: (r.therapist_note as string | null) ?? null,
  createdAt: iso(r.created_at),
});
