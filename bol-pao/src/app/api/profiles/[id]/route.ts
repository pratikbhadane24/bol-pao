import { ok } from "@/lib/api-response";
import { PROTECTED_FAMILY_MESSAGE, isProtectedDemoFamily } from "@/lib/demo-limits";
import { deleteProfile, getProfile, setProfileLang } from "@/server/db/repo";
import { HttpError, handle, parseJson } from "@/server/http";
import { IdSchema, ProfileLangBody } from "@/server/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const id = IdSchema.parse((await ctx.params).id);
  const profile = await getProfile(id);
  if (!profile) throw new HttpError(404, "Profile not found");
  return ok(profile);
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const id = IdSchema.parse((await ctx.params).id);
  if (isProtectedDemoFamily(id, process.env)) throw new HttpError(403, PROTECTED_FAMILY_MESSAGE);
  await deleteProfile(id);
  return ok({ deleted: id });
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const id = IdSchema.parse((await ctx.params).id);
  if (isProtectedDemoFamily(id, process.env)) throw new HttpError(403, PROTECTED_FAMILY_MESSAGE);
  const { lang } = await parseJson(req, ProfileLangBody);
  const profile = await setProfileLang(id, lang);
  if (!profile) throw new HttpError(404, "Profile not found");
  return ok(profile);
});
