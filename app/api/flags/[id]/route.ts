import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { flagInputSchema, flagPatchSchema } from "@/lib/schemas";
import { Flag } from "@/models/Flag";
import { getFlag } from "@/lib/queries";
import { flagToInput, getOwnedFlag, toStoredRules } from "@/lib/flags";
import { recordAudit } from "@/lib/audit";

type Ctx = RouteContext<"/api/flags/[id]">;

export async function GET(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    await connectDB();
    const flag = await getFlag(session.userId, id);
    if (!flag) return fail("Flag not found", 404);
    return ok({ flag });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const existing = await getOwnedFlag(session.userId, id);
    if (!existing) return fail("Flag not found", 404);

    const patch = flagPatchSchema.parse(await readJson(request));
    if (!Object.keys(patch).length) return fail("Nothing to update", 400);

    const merged = flagInputSchema.parse({ ...flagToInput(existing), ...patch });
    const projectId = existing.project;
    if (
      merged.key !== existing.key &&
      (await Flag.exists({ project: projectId, key: merged.key, _id: { $ne: existing._id } }))
    ) {
      return fail("A flag with that key already exists in this project", 409);
    }

    await Flag.updateOne(
      { _id: existing._id },
      {
        $set: {
          key: merged.key,
          name: merged.name,
          description: merged.description,
          type: merged.type,
          variations: merged.variations,
          defaultVariationIndex: merged.defaultVariationIndex,
          on: merged.on,
          archived: merged.archived,
          tags: merged.tags,
          rules: toStoredRules(merged.rules),
          rollout: merged.rollout,
        },
      },
    );

    await recordAudit({
      project: projectId,
      flag: existing._id,
      actor: new Types.ObjectId(session.userId),
      action: merged.archived ? "flag.archived" : "flag.updated",
      summary: `Updated ${merged.key}: ${Object.keys(patch).sort().join(", ")}.`,
    });

    return ok({ flag: await getFlag(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const existing = await getOwnedFlag(session.userId, id);
    if (!existing) return fail("Flag not found", 404);

    await Flag.updateOne({ _id: existing._id }, { $set: { archived: true } });
    await recordAudit({
      project: existing.project,
      flag: existing._id,
      actor: new Types.ObjectId(session.userId),
      action: "flag.archived",
      summary: `Archived ${existing.key}. Evaluation now returns its default variation.`,
    });
    return ok({ archived: true });
  } catch (error) {
    return handleError(error);
  }
}
