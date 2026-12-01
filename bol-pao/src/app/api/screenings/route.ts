import { ok } from "@/lib/api-response";
import { MIN_SCORABLE_ANSWERS, countScorable, summarizeScreening } from "@/domain/screening";
import { getProfile, listAttempts, saveScreening } from "@/server/db/repo";
import { HttpError, handle, parseJson } from "@/server/http";
import { ScreeningBody } from "@/server/schemas";

export const POST = handle(async (req: Request) => {
  const { profileId, sessionId } = await parseJson(req, ScreeningBody);
  const profile = await getProfile(profileId);
  if (!profile) throw new HttpError(404, "Profile not found");
  const attempts = await listAttempts(profileId, { sessionId });
  if (countScorable(attempts) < MIN_SCORABLE_ANSWERS) throw new HttpError(409, "Not enough answers to grade this check");
  const summary = summarizeScreening(attempts, profile.flags);
  return ok(await saveScreening({ profileId, ...summary }));
});
