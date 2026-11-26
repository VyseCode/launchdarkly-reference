import { fail, handleError, ok, readJson } from "@/lib/api";
import { evaluateSchema } from "@/lib/schemas";
import {
  EvaluationError,
  evaluationAdapter,
} from "@/lib/evaluation-adapter";

export async function POST(request: Request) {
  try {
    const body = evaluateSchema.parse(await readJson(request));
    const outcome = await evaluationAdapter.evaluate({
      sdkKey: body.sdkKey,
      flagKey: body.flagKey,
      user: body.user,
    });
    const variation = outcome.flag.variations[outcome.variationIndex];
    return ok({
      flagKey: outcome.flag.key,
      variation: variation?.value ?? null,
      variationIndex: outcome.variationIndex,
      reason: outcome.reason,
      valueType: outcome.flag.type,
      environmentId: outcome.environmentId.toString(),
    });
  } catch (error) {
    if (error instanceof EvaluationError) return fail(error.message, error.status);
    return handleError(error);
  }
}
