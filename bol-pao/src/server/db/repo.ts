import "server-only";
import type { LangCode, Level } from "@/content/types";
import type { RedFlag } from "@/domain/flags";
import type { AttemptResult } from "@/domain/scoring";
import type { ScreeningResult } from "@/domain/screening";
import { deleteRecording, deleteRecordings, saveRecording } from "@/server/storage/recordings";
import { getDb } from "./client";
import { accuracyBySound, firstAndLatestPaths } from "./progress";
import {
  type Attempt, type Profile, type ProfileKind, type Progress, type Screening, type Session, type SessionType,
  iso, toAttempt, toProfile, toScreening, toSession,
} from "./types";

export class RepoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RepoError";
  }
}

type Row = Record<string, unknown>;

/** Runs a query and turns driver errors into RepoError, so routes answer with a safe 500. */
async function q(what: string, run: () => Promise<readonly Row[]>): Promise<readonly Row[]> {
  try {
    return await run();
  } catch (err) {
    throw new RepoError(`${what}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function one(what: string, run: () => Promise<readonly Row[]>): Promise<Row> {
  const row = (await q(what, run))[0];
  if (!row) throw new RepoError(`${what}: no data`);
  return row;
}

const MAX_ATTEMPTS = 2000;

export async function createProfile(input: {
  kind: ProfileKind; name: string; ageYears: number | null; lang: LangCode; consentAt: string; flags: RedFlag[];
}): Promise<Profile> {
  const sql = getDb();
  return toProfile(await one("createProfile", () => sql`
    insert into profiles (kind, name, age_years, lang, consent_at, flags)
    values (${input.kind}, ${input.name}, ${input.ageYears}, ${input.lang}, ${input.consentAt}, ${input.flags})
    returning *`));
}

export async function listProfiles(): Promise<Profile[]> {
  const sql = getDb();
  return (await q("listProfiles", () => sql`select * from profiles order by created_at asc`)).map(toProfile);
}

export async function getProfile(id: string): Promise<Profile | null> {
  const sql = getDb();
  const row = (await q("getProfile", () => sql`select * from profiles where id = ${id}`))[0];
  return row ? toProfile(row) : null;
}

export async function setProfileLang(id: string, lang: LangCode): Promise<Profile | null> {
  const sql = getDb();
  const row = (await q("setProfileLang", () => sql`update profiles set lang = ${lang} where id = ${id} returning *`))[0];
  return row ? toProfile(row) : null;
}

export async function startSession(profileId: string, type: SessionType): Promise<Session> {
  const sql = getDb();
  return toSession(await one("startSession", () => sql`
    insert into sessions (profile_id, type) values (${profileId}, ${type}) returning *`));
}

export async function getSession(id: string): Promise<Session | null> {
  const sql = getDb();
  const row = (await q("getSession", () => sql`select * from sessions where id = ${id}`))[0];
  return row ? toSession(row) : null;
}

export async function endSession(id: string): Promise<Session> {
  const sql = getDb();
  return toSession(await one("endSession", () => sql`
    update sessions set ended_at = now() where id = ${id} returning *`));
}

export async function lastSessionAt(profileId: string): Promise<string | null> {
  const sql = getDb();
  const row = (await q("lastSessionAt", () => sql`
    select started_at from sessions where profile_id = ${profileId} order by started_at desc limit 1`))[0];
  return row ? iso(row.started_at) : null;
}

export async function saveAttempt(input: {
  profileId: string; sessionId: string; itemId: string; level: Level; result: AttemptResult; audioPath: string | null;
}): Promise<Attempt> {
  const sql = getDb();
  const { outcome, sound, heard } = input.result;
  return toAttempt(await one("saveAttempt", () => sql`
    insert into attempts (profile_id, session_id, item_id, level, outcome, sound, heard, audio_path)
    values (${input.profileId}, ${input.sessionId}, ${input.itemId}, ${input.level}, ${outcome}, ${sound}, ${heard}, ${input.audioPath})
    returning *`));
}

export async function listAttempts(profileId: string, opts: { sessionId?: string } = {}): Promise<Attempt[]> {
  const sql = getDb();
  const rows = await q("listAttempts", () => opts.sessionId
    ? sql`select * from attempts where profile_id = ${profileId} and session_id = ${opts.sessionId}
          order by created_at asc limit ${MAX_ATTEMPTS}`
    : sql`select * from attempts where profile_id = ${profileId} order by created_at asc limit ${MAX_ATTEMPTS}`);
  return rows.map(toAttempt);
}

export async function saveScreening(input: {
  profileId: string; result: ScreeningResult; accuracy: number; weakSounds: string[];
}): Promise<Screening> {
  const sql = getDb();
  return toScreening(await one("saveScreening", () => sql`
    insert into screenings (profile_id, result, accuracy, weak_sounds)
    values (${input.profileId}, ${input.result}, ${input.accuracy}, ${input.weakSounds})
    returning *`));
}

export async function markScreeningReviewed(id: string, note: string): Promise<Screening> {
  const sql = getDb();
  return toScreening(await one("markScreeningReviewed", () => sql`
    update screenings set reviewed_at = now(), therapist_note = ${note} where id = ${id} returning *`));
}

export async function latestScreening(profileId: string): Promise<Screening | null> {
  const sql = getDb();
  const row = (await q("latestScreening", () => sql`
    select * from screenings where profile_id = ${profileId} order by created_at desc limit 1`))[0];
  return row ? toScreening(row) : null;
}

export async function uploadRecording(profileId: string, blob: Blob): Promise<string> {
  try {
    return await saveRecording(profileId, blob);
  } catch (err) {
    throw new RepoError(`uploadRecording: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** Best-effort cleanup of a recording whose attempt row could not be saved. */
export async function discardRecording(path: string): Promise<void> {
  await deleteRecording(path).catch(() => undefined);
}

/** Recordings are served by our own route (/api/recordings/...), which validates the path. */
export function recordingUrl(path: string): string {
  return `/api/recordings/${path}`;
}

export async function getProgress(profileId: string): Promise<Progress> {
  const profile = await getProfile(profileId);
  if (!profile) throw new RepoError("getProgress: profile not found");
  const attempts = await listAttempts(profileId);
  const pairs = firstAndLatestPaths(attempts).map((p) => ({
    itemId: p.itemId, first: recordingUrl(p.first), latest: recordingUrl(p.latest),
  }));
  return { bySound: accuracyBySound(attempts, profile.lang), firstAndLatest: pairs };
}

/** Removes the audio first, so a failure never leaves recordings behind for a deleted family. */
export async function deleteProfile(id: string): Promise<void> {
  try {
    await deleteRecordings(id);
  } catch (err) {
    throw new RepoError(`deleteProfile recordings: ${err instanceof Error ? err.message : String(err)}`);
  }
  const sql = getDb();
  await q("deleteProfile", () => sql`delete from profiles where id = ${id}`);
}
