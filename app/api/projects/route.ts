import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { projectCreateSchema } from "@/lib/schemas";
import { Project } from "@/models/Project";
import { listProjects } from "@/lib/queries";
import { recordAudit } from "@/lib/audit";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    await connectDB();
    return ok(
      await listProjects(session.userId, {
        q: searchParams.get("q"),
        page: searchParams.get("page"),
        limit: searchParams.get("limit"),
        sort: searchParams.get("sort"),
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
    const body = projectCreateSchema.parse(await readJson(request));
    await connectDB();

    if (await Project.exists({ key: body.key })) {
      return fail("That project key is already in use", 409);
    }

    const project = await Project.create({
      name: body.name,
      key: body.key,
      description: body.description,
      owner: session.userId,
      members: [session.userId],
    });
    await recordAudit({
      project: project._id,
      actor: project.owner,
      action: "project.created",
      summary: `Created project ${project.name}.`,
    });

    return ok(
      {
        project: {
          id: project._id.toString(),
          name: project.name,
          key: project.key,
          description: project.description,
        },
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
