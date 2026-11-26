import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { objectId, projectUpdateSchema } from "@/lib/schemas";
import { Project } from "@/models/Project";
import { Environment } from "@/models/Environment";
import { Flag } from "@/models/Flag";
import { hasProjectAccess } from "@/lib/access";
import { getEnvironments, listFlags } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";

type Ctx = RouteContext<"/api/projects/[id]">;

async function authorized(userId: string, id: string) {
  const parsed = objectId.safeParse(id);
  if (!parsed.success) return null;
  if (!(await hasProjectAccess(userId, id))) return null;
  return new Types.ObjectId(id);
}

export async function GET(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    await connectDB();
    const objectKey = await authorized(session.userId, id);
    if (!objectKey) return fail("Project not found", 404);

    const project = await Project.findById(objectKey)
      .populate("owner", "name")
      .lean();
    if (!project) return fail("Project not found", 404);
    const [environments, flags] = await Promise.all([
      getEnvironments(session.userId, id),
      listFlags(session.userId, { projectId: id, limit: "50" }),
    ]);

    return ok({
      project: {
        id: project._id.toString(),
        name: project.name,
        key: project.key,
        description: project.description,
        ownerName: (project.owner as { name?: string } | null)?.name ?? "",
        createdAt: project.createdAt.toISOString(),
      },
      environments,
      flags: flags.items,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    await connectDB();
    const objectKey = await authorized(session.userId, id);
    if (!objectKey) return fail("Project not found", 404);

    const body = projectUpdateSchema.parse(await readJson(request));
    if (!Object.keys(body).length) return fail("Nothing to update", 400);
    if (body.key && (await Project.exists({ key: body.key, _id: { $ne: objectKey } }))) {
      return fail("That project key is already in use", 409);
    }

    const project = await Project.findByIdAndUpdate(objectKey, body, { returnDocument: "after" });
    if (!project) return fail("Project not found", 404);
    await recordAudit({
      project: project._id,
      actor: new Types.ObjectId(session.userId),
      action: "project.updated",
      summary: `Updated project ${project.name}.`,
    });
    return ok({ project: { id: project._id.toString(), name: project.name, key: project.key } });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    await connectDB();
    const objectKey = await authorized(session.userId, id);
    if (!objectKey) return fail("Project not found", 404);

    const flagIds = (await Flag.find({ project: objectKey }).select("_id").lean()).map(
      (flag) => flag._id,
    );
    const { AuditLog } = await import("@/models/AuditLog");
    const { FlagStat } = await import("@/models/FlagStat");

    await Promise.all([
      FlagStat.deleteMany({ flag: { $in: flagIds } }),
      AuditLog.deleteMany({ project: objectKey }),
      Flag.deleteMany({ project: objectKey }),
      Environment.deleteMany({ project: objectKey }),
      Project.deleteOne({ _id: objectKey }),
    ]);
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
