import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { getDashboardStats } from "@/lib/queries";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    return ok(await getDashboardStats(session.userId));
  } catch (error) {
    return handleError(error);
  }
}
