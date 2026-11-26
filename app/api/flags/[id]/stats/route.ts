import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getFlagStats } from "@/lib/queries";

type Ctx = RouteContext<"/api/flags/[id]/stats">;

export async function GET(request: Request, ctx: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await ctx.params;
    const { searchParams } = new URL(request.url);
    const stats = await getFlagStats(
      session.userId,
      id,
      searchParams.get("environmentId"),
    );
    if (!stats) return fail("Flag not found", 404);
    return ok(stats);
  } catch (error) {
    return handleError(error);
  }
}
