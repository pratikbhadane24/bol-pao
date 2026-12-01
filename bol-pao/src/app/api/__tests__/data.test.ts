// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { body, params, post, PROFILE, resetMocks, SESSION_ID } from "./mocks";

vi.mock("@/server/sarvam/router", () => ({ routeChat: vi.fn() }));
vi.mock("@/server/db/repo", () => ({
  getProfile: vi.fn(),
  listProfiles: vi.fn(async () => []),
  createProfile: vi.fn(async (i: any) => ({ id: "new", ...i })),
  deleteProfile: vi.fn(async () => undefined),
  setProfileLang: vi.fn(async (id: string, lang: string) => ({ id, lang })),
  getProgress: vi.fn(async () => ({ bySound: {}, firstAndLatest: [] })),
  listAttempts: vi.fn(),
  saveScreening: vi.fn(async (i: any) => ({ id: "sc", ...i })),
  markScreeningReviewed: vi.fn(async (id: string, note: string) => ({ id, therapistNote: note })),
  startSession: vi.fn(async (profileId: string, type: string) => ({ id: SESSION_ID, profileId, type })),
  endSession: vi.fn(async (id: string) => ({ id, endedAt: "now" })),
  latestScreening: vi.fn(async () => null),
  lastSessionAt: vi.fn(async () => null),
  recordingUrl: vi.fn((p: string) => `/api/recordings/${p}`),
}));

const { routeChat } = await import("@/server/sarvam/router");
const repo = await import("@/server/db/repo");
const profiles = await import("@/app/api/profiles/route");
const profile = await import("@/app/api/profiles/[id]/route");
const screenings = await import("@/app/api/screenings/route");
const latest = await import("@/app/api/profiles/[id]/screening/route");
const review = await import("@/app/api/screenings/[id]/review/route");
const sessions = await import("@/app/api/sessions/route");
const endSessionRoute = await import("@/app/api/sessions/[id]/end/route");
const progressRoute = await import("@/app/api/profiles/[id]/progress/route");
const coach = await import("@/app/api/coach/route");
const intent = await import("@/app/api/intent/route");
const summary = await import("@/app/api/therapist/summary/route");
const families = await import("@/app/api/therapist/families/route");
const family = await import("@/app/api/therapist/families/[id]/route");

const att = (outcome: string, sound: string | null = null) => ({ outcome, sound, heard: "x", itemId: "s-cat" });

describe("data routes", () => {
  beforeEach(() => {
    resetMocks();
    vi.mocked(repo.getProfile).mockResolvedValue(PROFILE);
  });

  it("creates a profile from a valid body", async () => {
    const res = await profiles.POST(post("/api/profiles", { kind: "child", name: "Aarav", ageYears: 3.5, lang: "en-IN", flags: [] }));
    expect((await body(res)).data.name).toBe("Aarav");
    expect(repo.createProfile).toHaveBeenCalledWith(expect.objectContaining({ consentAt: expect.any(String) }));
  });

  it("rejects a profile with an empty name", async () => {
    expect((await profiles.POST(post("/api/profiles", { kind: "child", name: "", ageYears: 3, lang: "en-IN", flags: [] }))).status).toBe(400);
  });

  it("deletes a profile", async () => {
    const res = await profile.DELETE(new Request("http://localhost/api/profiles/x", { method: "DELETE" }), params(PROFILE.id));
    expect(res.status).toBe(200);
    expect(repo.deleteProfile).toHaveBeenCalledWith(PROFILE.id);
  });

  it("keeps the demo families on the public demo, whatever case the id is sent in", async () => {
    vi.stubEnv("PUBLIC_DEMO", "true");
    const res = await profile.DELETE(new Request("http://localhost/api/profiles/x", { method: "DELETE" }), params("00000000-0000-4000-8000-000000000001"));
    vi.unstubAllEnvs();
    expect(res.status).toBe(403);
    expect(repo.deleteProfile).not.toHaveBeenCalled();
  });

  it("deletes a demo family when not running as the public demo", async () => {
    const res = await profile.DELETE(new Request("http://localhost/api/profiles/x", { method: "DELETE" }), params("00000000-0000-4000-8000-000000000001"));
    expect(res.status).toBe(200);
  });

  it("switches a family's language", async () => {
    const req = new Request("http://localhost/api/profiles/x", { method: "PATCH", body: JSON.stringify({ lang: "hi-IN" }) });
    const res = await profile.PATCH(req, params(PROFILE.id));
    expect(res.status).toBe(200);
    expect(repo.setProfileLang).toHaveBeenCalledWith(PROFILE.id, "hi-IN");
    expect((await body(res)).data.lang).toBe("hi-IN");
  });

  it("keeps a demo family's language fixed on the public demo", async () => {
    vi.stubEnv("PUBLIC_DEMO", "true");
    const req = new Request("http://localhost/api/profiles/x", { method: "PATCH", body: JSON.stringify({ lang: "hi-IN" }) });
    const res = await profile.PATCH(req, params("00000000-0000-4000-8000-000000000001"));
    vi.unstubAllEnvs();
    expect(res.status).toBe(403);
    expect(repo.setProfileLang).not.toHaveBeenCalled();
  });

  it("rejects a language the app does not speak", async () => {
    const req = new Request("http://localhost/api/profiles/x", { method: "PATCH", body: JSON.stringify({ lang: "fr-FR" }) });
    expect((await profile.PATCH(req, params(PROFILE.id))).status).toBe(400);
  });

  it("404s a language switch for an unknown family", async () => {
    vi.mocked(repo.setProfileLang).mockResolvedValueOnce(null);
    const req = new Request("http://localhost/api/profiles/x", { method: "PATCH", body: JSON.stringify({ lang: "hi-IN" }) });
    expect((await profile.PATCH(req, params(PROFILE.id))).status).toBe(404);
  });

  it("404s an unknown profile", async () => {
    vi.mocked(repo.getProfile).mockResolvedValue(null);
    expect((await profile.GET(new Request("http://localhost/api/profiles/x"), params(PROFILE.id))).status).toBe(404);
  });

  it("returns the latest screening wrapped so null is not an error", async () => {
    const res = await latest.GET(new Request("http://localhost/x"), params(PROFILE.id));
    expect((await body(res)).data).toEqual({ screening: null });
  });

  it("ends a session", async () => {
    const res = await endSessionRoute.POST(post("/x", {}), params(SESSION_ID));
    expect((await body(res)).data).toEqual({ id: SESSION_ID, endedAt: "now" });
  });

  it("returns progress and rejects a non-uuid id", async () => {
    expect((await body(await progressRoute.GET(new Request("http://localhost/x"), params(PROFILE.id)))).data).toEqual({ bySound: {}, firstAndLatest: [] });
    expect((await progressRoute.GET(new Request("http://localhost/x"), params("not-a-uuid"))).status).toBe(400);
  });

  it("starts a session", async () => {
    const res = await sessions.POST(post("/api/sessions", { profileId: PROFILE.id, type: "screening" }));
    expect((await body(res)).data.id).toBe(SESSION_ID);
  });

  it("computes and saves a screening from the session attempts", async () => {
    vi.mocked(repo.listAttempts).mockResolvedValue([
      ...Array(6).fill(att("correct")), ...Array(4).fill(att("substituted", "k")),
    ] as never);
    const out = await body(await screenings.POST(post("/api/screenings", { profileId: PROFILE.id, sessionId: SESSION_ID })));
    expect(out.data).toMatchObject({ result: "practise", accuracy: 0.6, weakSounds: ["k"] });
    expect(repo.listAttempts).toHaveBeenCalledWith(PROFILE.id, { sessionId: SESSION_ID });
  });

  it.each([
    ["all silent", []],
    ["mostly unclear", [...Array(5).fill(att("correct")), ...Array(5).fill(att("unclear"))]],
  ])("refuses to grade a screening that is %s", async (_why, rows) => {
    vi.mocked(repo.listAttempts).mockResolvedValue(rows as never);
    const res = await screenings.POST(post("/api/screenings", { profileId: PROFILE.id, sessionId: SESSION_ID }));
    expect(res.status).toBe(409);
    expect(repo.saveScreening).not.toHaveBeenCalled();
  });

  it("marks a screening reviewed", async () => {
    const res = await review.POST(post("/api/screenings/sc/review", { note: "ok" }), params("33333333-3333-4333-8333-333333333333"));
    expect((await body(res)).data.therapistNote).toBe("ok");
  });

  it("coach asks for Hindi tips in Devanagari", async () => {
    vi.mocked(routeChat).mockResolvedValue("क बोलो");
    await coach.POST(post("/api/coach", { itemTarget: "केला", heard: "तेला", sound: "k", lang: "hi-IN" }));
    const system = vi.mocked(routeChat).mock.calls[0][1][0].content;
    expect(system).toContain("Hindi");
    expect(system).toContain("Devanagari");
  });

  it("coach returns the LLM tip when it follows the rules", async () => {
    vi.mocked(routeChat).mockResolvedValue("Say k from your throat, like a cough!");
    const out = await body(await coach.POST(post("/api/coach", { itemTarget: "cat", heard: "tat", sound: "k", lang: "en-IN" })));
    expect(out.data.tip).toBe("Say k from your throat, like a cough!");
  });

  it.each([
    ["contains a blocked word", "This may be a speech diagnosis issue."],
    ["is longer than 15 words", "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen"],
  ])("coach falls back to the sound tip when the LLM output %s", async (_why, text) => {
    vi.mocked(routeChat).mockResolvedValue(text);
    const out = await body(await coach.POST(post("/api/coach", { itemTarget: "cat", heard: "tat", sound: "k", lang: "en-IN" })));
    expect(out.data.tip).toBe("'k' comes from the back of your throat — k, k.");
  });

  it("coach falls back when the LLM throws", async () => {
    vi.mocked(routeChat).mockRejectedValue(new Error("down"));
    const out = await body(await coach.POST(post("/api/coach", { itemTarget: "cat", heard: "tat", sound: "k", lang: "en-IN" })));
    expect(out.data.tip).toContain("throat");
  });

  it("intent uses keywords before the LLM", async () => {
    const out = await body(await intent.POST(post("/api/intent", { text: "show progress", lang: "en-IN" })));
    expect(out.data.intent).toBe("show_progress");
    expect(routeChat).not.toHaveBeenCalled();
  });

  it("intent asks the LLM when keywords miss and validates its answer", async () => {
    vi.mocked(routeChat).mockResolvedValue('{"intent":"delete_data"}');
    expect((await body(await intent.POST(post("/api/intent", { text: "wipe everything about him", lang: "en-IN" })))).data.intent).toBe("delete_data");
    vi.mocked(routeChat).mockResolvedValue('{"intent":"launch_rockets"}');
    expect((await body(await intent.POST(post("/api/intent", { text: "zzz", lang: "en-IN" })))).data.intent).toBeNull();
  });

  it("families lists each profile with its status colour", async () => {
    vi.mocked(repo.listProfiles).mockResolvedValue([PROFILE] as never);
    const out = await body(await families.GET());
    expect(out.data).toEqual([expect.objectContaining({ profile: PROFILE, colour: "grey", latest: null })]);
  });

  it("family detail returns flagged recordings as app audio urls", async () => {
    vi.mocked(repo.listAttempts).mockResolvedValue([
      { ...att("substituted", "k"), id: "a1", audioPath: "p/1.webm" },
      { ...att("correct"), id: "a2", audioPath: "p/2.webm" },
      { ...att("missing", "s"), id: "a3", audioPath: null },
    ] as never);
    const out = await body(await family.GET(new Request("http://localhost/x"), params(PROFILE.id)));
    expect(out.data.flagged).toEqual([expect.objectContaining({ id: "a1", url: "/api/recordings/p/1.webm" })]);
  });

  it("therapist summary uses routeChat with therapist_summary", async () => {
    vi.mocked(repo.listAttempts).mockResolvedValue([att("substituted", "k")] as never);
    vi.mocked(routeChat).mockResolvedValue("Aarav struggles with k.");
    const out = await body(await summary.POST(post("/api/therapist/summary", { profileId: PROFILE.id })));
    expect(out.data.summary).toBe("Aarav struggles with k.");
    expect(vi.mocked(routeChat).mock.calls[0][0]).toBe("therapist_summary");
  });
});
