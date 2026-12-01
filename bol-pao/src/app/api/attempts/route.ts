import { getPack } from "@/content";
import { ok } from "@/lib/api-response";
import { scoreAttempt } from "@/domain/scoring";
import { discardRecording, getProfile, getSession, saveAttempt, uploadRecording } from "@/server/db/repo";
import { HttpError, handle, isServiceHiccup, parseAudioForm } from "@/server/http";
import { findItem } from "@/server/items";
import { transcribe } from "@/server/sarvam/stt";
import { AttemptFields } from "@/server/schemas";

export const POST = handle(async (req: Request) => {
  const { fields, audio } = await parseAudioForm(req, AttemptFields);
  const profile = await getProfile(fields.profileId);
  if (!profile) throw new HttpError(404, "Profile not found");
  const session = await getSession(fields.sessionId);
  if (!session || session.profileId !== profile.id || session.endedAt !== null) {
    throw new HttpError(409, "Session is not open for this profile");
  }
  const item = findItem(profile.lang, fields.itemId);
  if (!item) throw new HttpError(404, "Item not found");

  let transcript: string;
  try {
    transcript = (await transcribe(audio, { lang: profile.lang, mode: "verbatim" })).transcript;
  } catch (err) {
    if (!isServiceHiccup(err)) throw err;
    return ok({ result: { outcome: "unclear", sound: null, heard: "" }, attempt: null, serviceIssue: true });
  }

  const result = scoreAttempt(item, transcript, getPack(profile.lang));
  const audioPath = await uploadRecording(profile.id, audio);
  try {
    const attempt = await saveAttempt({ ...fields, result, audioPath });
    return ok({ result, attempt, serviceIssue: false });
  } catch (err) {
    await discardRecording(audioPath);
    throw err;
  }
});
