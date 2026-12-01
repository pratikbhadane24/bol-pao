// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SarvamError } from "@/server/sarvam/http";
import { audioForm, body, post, PROFILE, resetMocks, SESSION_ID } from "./mocks";

vi.mock("@/server/sarvam/stt", () => ({ transcribe: vi.fn() }));
vi.mock("@/server/sarvam/tts", () => ({ synthesize: vi.fn() }));
vi.mock("@/server/db/repo", () => ({
  getProfile: vi.fn(),
  getSession: vi.fn(),
  saveAttempt: vi.fn(async (i: any) => ({ id: "att", ...i })),
  uploadRecording: vi.fn(async () => "p/x.webm"),
  discardRecording: vi.fn(async () => undefined),
  RepoError: class RepoError extends Error {},
}));

const { transcribe } = await import("@/server/sarvam/stt");
const { synthesize } = await import("@/server/sarvam/tts");
const repo = await import("@/server/db/repo");
const stt = await import("@/app/api/stt/route");
const attempts = await import("@/app/api/attempts/route");
const tts = await import("@/app/api/tts/route");

describe("speech routes", () => {
  beforeEach(() => {
    resetMocks();
    vi.mocked(repo.getProfile).mockResolvedValue(PROFILE);
    vi.mocked(repo.getSession).mockResolvedValue({ id: SESSION_ID, profileId: PROFILE.id, type: "practice", startedAt: "t", endedAt: null });
  });

  it.each([
    ["belongs to another profile", { profileId: "33333333-3333-4333-8333-333333333333", endedAt: null }],
    ["has already ended", { profileId: PROFILE.id, endedAt: "2026-11-26T01:00:00Z" }],
  ])("/api/attempts rejects a session that %s", async (_why, session) => {
    vi.mocked(repo.getSession).mockResolvedValue({ id: SESSION_ID, type: "practice", startedAt: "t", ...session });
    const form = audioForm({ profileId: PROFILE.id, sessionId: SESSION_ID, itemId: "w-cat", level: "word" });
    const res = await attempts.POST(post("/api/attempts", form));
    expect(res.status).toBe(409);
    expect(transcribe).not.toHaveBeenCalled();
    expect(repo.saveAttempt).not.toHaveBeenCalled();
  });

  it("/api/stt returns the transcript", async () => {
    vi.mocked(transcribe).mockResolvedValue({ transcript: "show progress", languageCode: "en-IN" });
    const res = await stt.POST(post("/api/stt", audioForm({ lang: "en-IN", mode: "transcribe" })));
    expect((await body(res)).data).toEqual({ transcript: "show progress", serviceIssue: false });
  });

  it("/api/stt treats a rate limit as an empty transcript with serviceIssue", async () => {
    vi.mocked(transcribe).mockRejectedValue(new SarvamError("rate_limit", "429"));
    const res = await stt.POST(post("/api/stt", audioForm({ lang: "en-IN", mode: "verbatim" })));
    expect(res.status).toBe(200);
    expect((await body(res)).data).toEqual({ transcript: "", serviceIssue: true });
  });

  it("/api/stt rejects a bad mode with 400", async () => {
    const res = await stt.POST(post("/api/stt", audioForm({ lang: "en-IN", mode: "shout" })));
    expect(res.status).toBe(400);
    expect((await body(res)).success).toBe(false);
  });

  it("/api/stt rejects audio over 2 MB with 413", async () => {
    const res = await stt.POST(post("/api/stt", audioForm({ lang: "en-IN", mode: "verbatim" }, 2 * 1024 * 1024 + 1)));
    expect(res.status).toBe(413);
  });

  it("/api/attempts scores tat for cat as substituted k and saves it", async () => {
    vi.mocked(transcribe).mockResolvedValue({ transcript: "tat", languageCode: "en-IN" });
    const form = audioForm({ profileId: PROFILE.id, sessionId: SESSION_ID, itemId: "w-cat", level: "word" });
    const out = await body(await attempts.POST(post("/api/attempts", form)));
    expect(out.data.result).toEqual({ outcome: "substituted", sound: "k", heard: "tat" });
    expect(repo.saveAttempt).toHaveBeenCalledWith(expect.objectContaining({ itemId: "w-cat", audioPath: "p/x.webm" }));
  });

  it("/api/attempts removes the stored recording when saving the attempt fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(transcribe).mockResolvedValue({ transcript: "cat", languageCode: "en-IN" });
    vi.mocked(repo.saveAttempt).mockRejectedValueOnce(new Error("db down"));
    const form = audioForm({ profileId: PROFILE.id, sessionId: SESSION_ID, itemId: "w-cat", level: "word" });
    const res = await attempts.POST(post("/api/attempts", form));
    expect(res.status).toBe(500);
    expect(repo.discardRecording).toHaveBeenCalledWith("p/x.webm");
  });

  it("/api/attempts does not save when the speech service fails", async () => {
    vi.mocked(transcribe).mockRejectedValue(new SarvamError("server", "500"));
    const form = audioForm({ profileId: PROFILE.id, sessionId: SESSION_ID, itemId: "w-cat", level: "word" });
    const out = await body(await attempts.POST(post("/api/attempts", form)));
    expect(out.data).toMatchObject({ result: { outcome: "unclear" }, serviceIssue: true, attempt: null });
    expect(repo.saveAttempt).not.toHaveBeenCalled();
  });

  it("/api/attempts 404s for an unknown item", async () => {
    const form = audioForm({ profileId: PROFILE.id, sessionId: SESSION_ID, itemId: "nope", level: "word" });
    expect((await attempts.POST(post("/api/attempts", form))).status).toBe(404);
  });

  it("/api/tts caches identical requests", async () => {
    vi.mocked(synthesize).mockResolvedValue({ audioBase64: "QUJD", mime: "audio/mpeg" });
    const req = () => post("/api/tts", { text: "Hello there", lang: "en-IN" });
    expect((await body(await tts.POST(req()))).data).toEqual({ audioBase64: "QUJD", mime: "audio/mpeg" });
    await tts.POST(req());
    expect(synthesize).toHaveBeenCalledTimes(1);
  });

  it("/api/tts rejects text over 300 characters", async () => {
    expect((await tts.POST(post("/api/tts", { text: "a".repeat(301), lang: "en-IN" }))).status).toBe(400);
  });
});
