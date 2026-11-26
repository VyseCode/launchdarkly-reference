import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { ruleSchema } from "@/lib/schemas";
import { Flag } from "@/models/Flag";
import { getOwnedFlag } from "@/lib/flags";
import { getFlag } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";

type Ctx = RouteContext<"/api/flags/[id]/rules">;

export async function POST(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const flag = await getOwnedFlag(session.userId, id);
    if (!flag) return fail("Flag not found", 404);

    const rule = ruleSchema.parse(await readJson(request));
    if (rule.variationIndex >= flag.variations.length) {
      return fail("Rule variation must point to an existing variation", 400);
    }

    await Flag.updateOne(
      { _id: flag._id },
      {
        $push: {
          rules: {
            attribute: rule.attribute,
            operator: rule.operator,
            values: rule.values,
            variationIndex: rule.variationIndex,
            enabled: rule.enabled,
          },
        },
      },
    );
    await recordAudit({
      project: flag.project,
      flag: flag._id,
      actor: new Types.ObjectId(session.userId),
      action: "rule.added",
      summary: `Added a ${rule.attribute} ${rule.operator} targeting rule to ${flag.key}.`,
    });
    return ok({ flag: await getFlag(session.userId, id) }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const flag = await getOwnedFlag(session.userId, id);
    if (!flag) return fail("Flag not found", 404);

    const body = (await readJson(request)) as { rules?: unknown };
    const parsed = ruleSchema.array().max(20).safeParse(body.rules);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid rules", 400);
    }
    if (parsed.data.some((rule) => rule.variationIndex >= flag.variations.length)) {
      return fail("Rule variation must point to an existing variation", 400);
    }

    const knownIds = new Set(flag.rules.map((rule) => rule._id.toString()));
    const rules = parsed.data.map((rule) => {
      const keep = rule.id && knownIds.has(rule.id);
      return {
        ...(keep ? { _id: new Types.ObjectId(rule.id as string) } : {}),
        attribute: rule.attribute,
        operator: rule.operator,
        values: rule.values,
        variationIndex: rule.variationIndex,
        enabled: rule.enabled,
      };
    });

    await Flag.updateOne({ _id: flag._id }, { $set: { rules } });
    await recordAudit({
      project: flag.project,
      flag: flag._id,
      actor: new Types.ObjectId(session.userId),
      action: "rules.reordered",
      summary: `Updated targeting rule order and precedence for ${flag.key}.`,
    });
    return ok({ flag: await getFlag(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}
