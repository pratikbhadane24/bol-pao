import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { getServerEnv } from "@/lib/env";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const UUID_RE = new RegExp(`^${UUID}$`);
const PATH_RE = new RegExp(`^${UUID}/${UUID}\\.webm$`);

/** Recordings live at `<RECORDINGS_DIR>/<profileId>/<uuid>.webm`. Only that exact shape is accepted. */
export function isRecordingPath(path: string): boolean {
  return PATH_RE.test(path);
}

const root = (): string => resolve(getServerEnv().recordingsDir);

export async function saveRecording(profileId: string, blob: Blob): Promise<string> {
  if (!UUID_RE.test(profileId)) throw new Error("Invalid profile id");
  const path = `${profileId}/${crypto.randomUUID()}.webm`;
  await mkdir(join(root(), profileId), { recursive: true });
  await writeFile(join(root(), path), Buffer.from(await blob.arrayBuffer()));
  return path;
}

export async function readRecording(path: string): Promise<Buffer | null> {
  if (!isRecordingPath(path)) throw new Error("Invalid recording path");
  try {
    return await readFile(join(root(), path));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function deleteRecording(path: string): Promise<void> {
  if (!isRecordingPath(path)) throw new Error("Invalid recording path");
  await rm(join(root(), path), { force: true });
}

export async function deleteRecordings(profileId: string): Promise<void> {
  if (!UUID_RE.test(profileId)) throw new Error("Invalid profile id");
  await rm(join(root(), profileId), { recursive: true, force: true });
}
