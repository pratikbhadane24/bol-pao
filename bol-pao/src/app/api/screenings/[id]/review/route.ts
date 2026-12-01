import { ok } from "@/lib/api-response";
import { markScreeningReviewed } from "@/server/db/repo";
import { handle, parseJson } from "@/server/http";
import { IdSchema, ReviewBody } from "@/server/schemas";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = IdSchema.parse((await ctx.params).id);
  const { note } = await parseJson(req, ReviewBody);
  return ok(await markScreeningReviewed(id, note));
});
