import { fail } from "@/lib/api-response";
import { handle } from "@/server/http";
import { isRecordingPath, readRecording } from "@/server/storage/recordings";

type Ctx = { params: Promise<{ profileId: string; file: string }> };

/** Plays back a stored recording (before/after clips, therapist review). Path shape is validated. */
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const { profileId, file } = await params;
  const path = `${profileId}/${file}`;
  if (!isRecordingPath(path)) return fail("Invalid recording path", 400);
  const audio = await readRecording(path);
  if (!audio) return fail("Recording not found", 404);
  return new Response(new Uint8Array(audio), {
    headers: { "content-type": "audio/webm", "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600" },
  });
});
