import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getAudit } from "@/lib/queries";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    return ok({
      entries: await getAudit(session.userId, {
        projectId: searchParams.get("projectId"),
        limit: searchParams.get("limit"),
      }),
    });
  } catch (error) {
    return handleError(error);
  }
}
