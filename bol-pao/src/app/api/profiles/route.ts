import { ok } from "@/lib/api-response";
import { createProfile, listProfiles } from "@/server/db/repo";
import { handle, parseJson } from "@/server/http";
import { ProfileBody } from "@/server/schemas";

export const GET = handle(async () => ok(await listProfiles()));

export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, ProfileBody);
  return ok(await createProfile({ ...input, consentAt: new Date().toISOString() }));
});
