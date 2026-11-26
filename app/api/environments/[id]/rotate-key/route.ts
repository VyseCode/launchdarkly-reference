import { Types } from "mongoose";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { Environment } from "@/models/Environment";
import { recordAudit } from "@/lib/audit";
import { assertEnvironmentAccess, generateSdkKey } from "@/lib/environments";

type Ctx = RouteContext<"/api/environments/[id]/rotate-key">;

export async function POST(_request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const environmentId = await assertEnvironmentAccess(session.userId, id);
    if (!environmentId) return fail("Environment not found", 404);

    const before = await Environment.findById(environmentId).select("name").lean();
    const environment = await Environment.findByIdAndUpdate(
      environmentId,
      { sdkKey: generateSdkKey() },
      { returnDocument: "after" },
    ).select("sdkKey project");
    if (!environment || !before) return fail("Environment not found", 404);

    await recordAudit({
      project: environment.project,
      actor: new Types.ObjectId(session.userId),
      action: "environment.key-rotated",
      summary: `Rotated the SDK key for the ${before.name} environment.`,
    });

    return ok({ sdkKey: environment.sdkKey });
  } catch (error) {
    return handleError(error);
  }
}
