import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { rolloutSchema } from "@/lib/schemas";
import { Flag } from "@/models/Flag";
import { getOwnedFlag } from "@/lib/flags";
import { getFlag } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";

type Ctx = RouteContext<"/api/flags/[id]/rollout">;

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const flag = await getOwnedFlag(session.userId, id);
    if (!flag) return fail("Flag not found", 404);

    const rollout = rolloutSchema.parse(await readJson(request));
    if (rollout.variationIndex >= flag.variations.length) {
      return fail("Rollout variation must point to an existing variation", 400);
    }

    await Flag.updateOne({ _id: flag._id }, { $set: { rollout } });
    await recordAudit({
      project: flag.project,
      flag: flag._id,
      actor: new Types.ObjectId(session.userId),
      action: "rollout.updated",
      summary: `Set ${flag.key} rollout to ${rollout.percentage}% on variation ${rollout.variationIndex}.`,
    });
    return ok({ flag: await getFlag(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}
