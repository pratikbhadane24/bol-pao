import { ok } from "@/lib/api-response";
import { startSession } from "@/server/db/repo";
import { handle, parseJson } from "@/server/http";
import { SessionBody } from "@/server/schemas";

export const POST = handle(async (req: Request) => {
  const { profileId, type } = await parseJson(req, SessionBody);
  return ok(await startSession(profileId, type));
});
