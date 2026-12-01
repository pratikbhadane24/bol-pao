// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

const PROFILE = "00000000-0000-4000-8000-000000000001";
const FILE = "00000000-0000-4000-8000-00000000beef.webm";

vi.mock("@/server/storage/recordings", async (orig) => ({
  ...(await orig<typeof import("@/server/storage/recordings")>()),
  readRecording: vi.fn(async (path: string) => (path === `${PROFILE}/${FILE}` ? Buffer.from("audio-bytes") : null)),
}));

const route = await import("@/app/api/recordings/[profileId]/[file]/route");
const call = (profileId: string, file: string) =>
  route.GET(new Request("http://localhost/x"), { params: Promise.resolve({ profileId, file }) });

describe("GET /api/recordings/:profileId/:file", () => {
  it("streams a stored recording as webm audio", async () => {
    const res = await call(PROFILE, FILE);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/webm");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("audio-bytes");
  });

  it("answers 404 when the recording is gone", async () => {
    expect((await call(PROFILE, "00000000-0000-4000-8000-00000000dead.webm")).status).toBe(404);
  });

  it("answers 400 for a path that is not profile-uuid/file-uuid.webm", async () => {
    expect((await call("..", "passwd")).status).toBe(400);
    expect((await call(PROFILE, "../x.webm")).status).toBe(400);
  });
});
