import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { flagInputSchema } from "@/lib/schemas";
import { Flag } from "@/models/Flag";
import { hasProjectAccess } from "@/lib/access";
import { listFlags } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";
import { toStoredRules } from "@/lib/flags";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    await connectDB();
    return ok(
      await listFlags(session.userId, {
        q: searchParams.get("q"),
        status: searchParams.get("status"),
        type: searchParams.get("type"),
        projectId: searchParams.get("projectId"),
        page: searchParams.get("page"),
        limit: searchParams.get("limit"),
        sort: searchParams.get("sort"),
        order: searchParams.get("order"),
      }),
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = flagInputSchema.parse(await readJson(request));
    await connectDB();

    if (!(await hasProjectAccess(session.userId, body.projectId))) {
      return fail("Project not found", 404);
    }
    const projectId = new Types.ObjectId(body.projectId);
    if (await Flag.exists({ project: projectId, key: body.key })) {
      return fail("A flag with that key already exists in this project", 409);
    }

    const flag = await Flag.create({
      project: projectId,
      key: body.key,
      name: body.name,
      description: body.description,
      type: body.type,
      variations: body.variations,
      defaultVariationIndex: body.defaultVariationIndex,
      on: body.on,
      archived: body.archived,
      tags: body.tags,
      rules: toStoredRules(body.rules),
      rollout: body.rollout,
      owner: session.userId,
    });
    await recordAudit({
      project: projectId,
      flag: flag._id,
      actor: new Types.ObjectId(session.userId),
      action: "flag.created",
      summary: `Created ${flag.key} (${flag.type}).`,
    });

    return ok({ flag: { id: flag._id.toString(), key: flag.key, name: flag.name } }, 201);
  } catch (error) {
    return handleError(error);
  }
}
