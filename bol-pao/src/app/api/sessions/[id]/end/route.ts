import { ok } from "@/lib/api-response";
import { endSession } from "@/server/db/repo";
import { handle } from "@/server/http";
import { IdSchema } from "@/server/schemas";

export const POST = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = IdSchema.parse((await ctx.params).id);
  return ok(await endSession(id));
});
