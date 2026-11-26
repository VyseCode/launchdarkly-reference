import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { toggleSchema } from "@/lib/schemas";
import { Flag } from "@/models/Flag";
import { getOwnedFlag } from "@/lib/flags";
import { recordAudit } from "@/lib/audit";

type Ctx = RouteContext<"/api/flags/[id]/toggle">;

export async function POST(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const existing = await getOwnedFlag(session.userId, id);
    if (!existing) return fail("Flag not found", 404);

    const { on } = toggleSchema.parse(await readJson(request));
    await Flag.updateOne({ _id: existing._id }, { $set: { on } });
    await recordAudit({
      project: existing.project,
      flag: existing._id,
      actor: new Types.ObjectId(session.userId),
      action: on ? "flag.enabled" : "flag.disabled",
      summary: `${on ? "Enabled" : "Disabled"} ${existing.key}.`,
    });
    return ok({ id: existing._id.toString(), on });
  } catch (error) {
    return handleError(error);
  }
}
