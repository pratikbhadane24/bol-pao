import { ok } from "@/lib/api-response";
import { getProfile, latestScreening, listAttempts, recordingUrl } from "@/server/db/repo";
import { HttpError, handle } from "@/server/http";
import { IdSchema } from "@/server/schemas";

const MAX_FLAGGED = 20;

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = IdSchema.parse((await ctx.params).id);
  const profile = await getProfile(id);
  if (!profile) throw new HttpError(404, "Profile not found");
  const [screening, attempts] = await Promise.all([latestScreening(id), listAttempts(id)]);
  const errors = attempts
    .filter((a) => (a.outcome === "substituted" || a.outcome === "missing") && a.audioPath)
    .slice(-MAX_FLAGGED);
  const flagged = errors.map((a) => ({ ...a, url: recordingUrl(a.audioPath as string) }));
  return ok({ profile, screening, flagged, totalAttempts: attempts.length });
});
