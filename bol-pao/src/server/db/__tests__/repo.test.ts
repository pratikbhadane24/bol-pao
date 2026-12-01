// @vitest-environment node
import { afterAll, describe, expect, it } from "vitest";
import {
  createProfile,
  deleteProfile,
  endSession,
  getProfile,
  getProgress,
  latestScreening,
  listAttempts,
  listProfiles,
  markScreeningReviewed,
  saveAttempt,
  saveScreening,
  setProfileLang,
  startSession,
  uploadRecording,
} from "@/server/db/repo";
import { getDb } from "@/server/db/client";
import { readRecording } from "@/server/storage/recordings";

const hasDb = Boolean(process.env.DATABASE_URL);
if (!hasDb) {
  console.warn("repo.test: skipped — start the test database and create .env.test.local (see README)");
}

const created: string[] = [];
const newChild = async () => {
  const p = await createProfile({ kind: "child", name: "Test Kid", ageYears: 4, lang: "en-IN", consentAt: new Date().toISOString(), flags: [] });
  created.push(p.id);
  return p;
};

describe.skipIf(!hasDb)("repo (postgres)", () => {
  afterAll(async () => {
    await Promise.all(created.map((id) => deleteProfile(id).catch(() => undefined)));
  });

  it("switches a profile's language, and returns null for an unknown one", async () => {
    const p = await newChild();
    expect((await setProfileLang(p.id, "hi-IN"))?.lang).toBe("hi-IN");
    expect((await getProfile(p.id))?.lang).toBe("hi-IN");
    expect(await setProfileLang("99999999-9999-4999-8999-999999999999", "hi-IN")).toBeNull();
  });

  it("creates and reads back a profile", async () => {
    const p = await newChild();
    expect(await getProfile(p.id)).toEqual(p);
    expect((await listProfiles()).map((x) => x.id)).toContain(p.id);
    expect(p).toMatchObject({ kind: "child", name: "Test Kid", ageYears: 4, lang: "en-IN", flags: [] });
  });

  it("returns timestamps as ISO strings and numbers as numbers, like the API promises", async () => {
    const p = await newChild();
    expect(typeof p.createdAt).toBe("string");
    expect(new Date(p.createdAt).toISOString()).toBe(p.createdAt);
    const sc = await saveScreening({ profileId: p.id, result: "practise", accuracy: 0.6, weakSounds: ["k"] });
    expect(sc.accuracy).toBe(0.6);
    expect(sc.reviewedAt).toBeNull();
  });

  it("lists the two seeded demo profiles", async () => {
    const ids = (await listProfiles()).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"]));
  });

  it("returns null for an unknown profile", async () => {
    expect(await getProfile("00000000-0000-4000-8000-00000000dead")).toBeNull();
  });

  it("saved attempts show up in progress per sound", async () => {
    const p = await newChild();
    const s = await startSession(p.id, "practice");
    await saveAttempt({ profileId: p.id, sessionId: s.id, itemId: "w-cat", level: "word", result: { outcome: "substituted", sound: "k", heard: "tat" }, audioPath: null });
    await saveAttempt({ profileId: p.id, sessionId: s.id, itemId: "w-cat", level: "word", result: { outcome: "correct", sound: null, heard: "cat" }, audioPath: null });
    await saveAttempt({ profileId: p.id, sessionId: s.id, itemId: "w-cat", level: "word", result: { outcome: "unclear", sound: null, heard: "" }, audioPath: null });
    const ended = await endSession(s.id);
    expect(ended.endedAt).not.toBeNull();

    const progress = await getProgress(p.id);
    expect(progress.bySound.k).toHaveLength(1);
    expect(progress.bySound.k[0].accuracy).toBe(0.5);
    expect(progress.firstAndLatest).toEqual([]);
    expect((await listAttempts(p.id)).length).toBe(3);
  });

  it("stores screenings and therapist review", async () => {
    const p = await newChild();
    const sc = await saveScreening({ profileId: p.id, result: "practise", accuracy: 0.6, weakSounds: ["k"] });
    const reviewed = await markScreeningReviewed(sc.id, "Looks right");
    expect(reviewed.reviewedAt).not.toBeNull();
    expect((await latestScreening(p.id))?.therapistNote).toBe("Looks right");
  });

  it("deleteProfile removes rows and stored recordings", async () => {
    const p = await newChild();
    const s = await startSession(p.id, "practice");
    const path = await uploadRecording(p.id, new Blob(["fake-audio"], { type: "audio/webm" }));
    expect(path.startsWith(`${p.id}/`)).toBe(true);
    await saveAttempt({ profileId: p.id, sessionId: s.id, itemId: "w-cat", level: "word", result: { outcome: "correct", sound: null, heard: "cat" }, audioPath: path });

    expect((await readRecording(path))?.toString()).toBe("fake-audio");

    await deleteProfile(p.id);

    expect(await getProfile(p.id)).toBeNull();
    expect(await readRecording(path)).toBeNull();
    const [{ count }] = await getDb()`select count(*)::int as count from attempts where profile_id = ${p.id}`;
    expect(count).toBe(0);
  });
});
