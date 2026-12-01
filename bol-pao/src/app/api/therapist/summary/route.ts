import { ok } from "@/lib/api-response";
import { summarizeScreening } from "@/domain/screening";
import { getProfile, latestScreening, listAttempts } from "@/server/db/repo";
import { HttpError, handle, parseJson } from "@/server/http";
import { routeChat } from "@/server/sarvam/router";
import { SummaryBody } from "@/server/schemas";

const RECENT = 60;

export const POST = handle(async (req: Request) => {
  const { profileId } = await parseJson(req, SummaryBody);
  const profile = await getProfile(profileId);
  if (!profile) throw new HttpError(404, "Profile not found");
  const attempts = (await listAttempts(profileId)).slice(-RECENT);
  const screening = await latestScreening(profileId);
  const stats = summarizeScreening(attempts, profile.flags);
  const facts = {
    kind: profile.kind, ageYears: profile.ageYears, flags: profile.flags,
    latestScreening: screening?.result ?? null, recentAccuracy: stats.accuracy, weakSounds: stats.weakSounds,
    recentErrors: attempts.filter((a) => a.outcome !== "correct" && a.outcome !== "unclear").slice(-10).map((a) => ({ item: a.itemId, heard: a.heard, sound: a.sound })),
  };
  const summary = await routeChat("therapist_summary", [
    {
      role: "system",
      content: "You assist a registered speech-language therapist. Write 3 short bullet points: progress, patterns in errors, suggested focus. Plain English. Do not diagnose.",
    },
    { role: "user", content: JSON.stringify(facts) },
  ]);
  return ok({ summary });
});
