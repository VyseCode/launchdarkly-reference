import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { Flag } from "@/models/Flag";
import { getOwnedFlag } from "@/lib/flags";
import { getFlag } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";
import { Types } from "mongoose";

type Ctx = RouteContext<"/api/flags/[id]/rules/[ruleId]">;

export async function DELETE(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id, ruleId } = await ctx.params;
    const flag = await getOwnedFlag(session.userId, id);
    if (!flag) return fail("Flag not found", 404);
    if (!Types.ObjectId.isValid(ruleId) || !flag.rules.some((rule) => rule._id.toString() === ruleId)) {
      return fail("Rule not found", 404);
    }

    await Flag.updateOne(
      { _id: flag._id },
      { $pull: { rules: { _id: new Types.ObjectId(ruleId) } } },
    );
    await recordAudit({
      project: flag.project,
      flag: flag._id,
      actor: new Types.ObjectId(session.userId),
      action: "rule.removed",
      summary: `Removed a targeting rule from ${flag.key}.`,
    });
    return ok({ flag: await getFlag(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}
