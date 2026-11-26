import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { environmentCreateSchema, objectId } from "@/lib/schemas";
import { Environment } from "@/models/Environment";
import { hasProjectAccess } from "@/lib/access";
import { getEnvironments } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";
import { generateSdkKey } from "@/lib/environments";

type Ctx = RouteContext<"/api/projects/[id]/environments">;

async function authorized(userId: string, id: string): Promise<boolean> {
  return objectId.safeParse(id).success && (await hasProjectAccess(userId, id));
}

export async function GET(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    if (!(await authorized(session.userId, id))) return fail("Project not found", 404);
    await connectDB();
    return ok({ environments: await getEnvironments(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    if (!(await authorized(session.userId, id))) return fail("Project not found", 404);
    const body = environmentCreateSchema.parse(await readJson(request));
    await connectDB();

    const projectKey = new Types.ObjectId(id);
    if (await Environment.exists({ project: projectKey, name: body.name })) {
      return fail(`The ${body.name} environment already exists`, 409);
    }

    const environment = await Environment.create({
      project: projectKey,
      name: body.name,
      label: body.label,
      sdkKey: generateSdkKey(),
    });
    await recordAudit({
      project: projectKey,
      actor: new Types.ObjectId(session.userId),
      action: "environment.created",
      summary: `Added the ${body.name} environment.`,
    });

    return ok(
      {
        environment: {
          id: environment._id.toString(),
          projectId: id,
          name: environment.name,
          label: environment.label,
          sdkKey: environment.sdkKey,
        },
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
