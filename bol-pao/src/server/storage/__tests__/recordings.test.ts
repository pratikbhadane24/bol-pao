// @vitest-environment node
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteRecording, deleteRecordings, isRecordingPath, readRecording, saveRecording } from "@/server/storage/recordings";

const PROFILE = "00000000-0000-4000-8000-000000000001";
let dir: string;

describe("recordings on disk", () => {
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "bolpao-rec-"));
    vi.stubEnv("RECORDINGS_DIR", dir);
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it("saves a recording under the profile and reads it back", async () => {
    const path = await saveRecording(PROFILE, new Blob(["fake-audio"], { type: "audio/webm" }));
    expect(path).toMatch(new RegExp(`^${PROFILE}/[0-9a-f-]{36}\\.webm$`));
    expect((await readRecording(path))?.toString()).toBe("fake-audio");
  });

  it("returns null for a recording that does not exist", async () => {
    expect(await readRecording(`${PROFILE}/00000000-0000-4000-8000-00000000beef.webm`)).toBeNull();
  });

  it("deletes every recording of a profile and tolerates a profile with none", async () => {
    const a = await saveRecording(PROFILE, new Blob(["a"]));
    const b = await saveRecording(PROFILE, new Blob(["b"]));
    await deleteRecordings(PROFILE);
    expect(await readRecording(a)).toBeNull();
    expect(await readRecording(b)).toBeNull();
    await expect(deleteRecordings("00000000-0000-4000-8000-00000000cafe")).resolves.toBeUndefined();
  });

  it("deletes one recording and ignores one that is already gone", async () => {
    const keep = await saveRecording(PROFILE, new Blob(["keep"]));
    const drop = await saveRecording(PROFILE, new Blob(["drop"]));
    await deleteRecording(drop);
    await deleteRecording(drop);
    expect(await readRecording(drop)).toBeNull();
    expect((await readRecording(keep))?.toString()).toBe("keep");
    await expect(deleteRecording("../x.webm")).rejects.toThrow("Invalid recording path");
  });

  it("only accepts profile-uuid/file-uuid.webm paths, so nothing outside the folder can be read", async () => {
    expect(isRecordingPath(`${PROFILE}/00000000-0000-4000-8000-00000000beef.webm`)).toBe(true);
    for (const bad of ["../etc/passwd", `${PROFILE}/../../secret.webm`, `${PROFILE}/x.webm`, "a/b/c.webm", `/${PROFILE}/00000000-0000-4000-8000-00000000beef.webm`]) {
      expect(isRecordingPath(bad)).toBe(false);
    }
    await expect(readRecording("../etc/passwd")).rejects.toThrow("Invalid recording path");
    await expect(deleteRecordings("../..")).rejects.toThrow("Invalid profile id");
  });
});
