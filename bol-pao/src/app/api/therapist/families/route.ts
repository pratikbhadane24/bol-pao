import { daysSince, sortFamilies, statusColour } from "@/features/therapist/status";
import { ok } from "@/lib/api-response";
import { lastSessionAt, latestScreening, listProfiles } from "@/server/db/repo";
import { handle } from "@/server/http";

export const GET = handle(async () => {
  const profiles = await listProfiles();
  const rows = await Promise.all(
    profiles.map(async (profile) => {
      const [latest, last] = await Promise.all([latestScreening(profile.id), lastSessionAt(profile.id)]);
      const colour = statusColour({
        flags: profile.flags,
        latest: latest?.result ?? null,
        reviewed: Boolean(latest?.reviewedAt),
        daysSinceLastSession: daysSince(last),
      });
      return { profile, latest, lastSessionAt: last, colour };
    }),
  );
  return ok(sortFamilies(rows));
});
