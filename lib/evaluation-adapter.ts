import { Types } from "mongoose";
import { Environment } from "@/models/Environment";
import { Flag, type IFlag } from "@/models/Flag";
import { FlagStat } from "@/models/FlagStat";
import type { EvalUser } from "@/lib/types";

export class EvaluationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "EvaluationError";
  }
}

export interface EvaluationInput {
  sdkKey: string;
  flagKey: string;
  user: EvalUser;
}

export interface EvaluationOutcome {
  flag: IFlag;
  environmentId: Types.ObjectId;
  variationIndex: number;
  reason: string;
}

export interface EvaluationAdapter {
  evaluate(input: EvaluationInput): Promise<EvaluationOutcome>;
}

export function bucketFor(flagKey: string, userKey: string): number {
  const source = `${flagKey}:${userKey}`;
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 100;
}

function attributeFor(user: EvalUser, attribute: string): string | undefined {
  if (attribute === "email") return user.email;
  if (attribute === "country") return user.country;
  if (attribute === "plan") return user.plan;
  return undefined;
}

function ruleMatches(rule: IFlag["rules"][number], user: EvalUser): boolean {
  const actual = attributeFor(user, rule.attribute);
  if (actual === undefined) return false;
  const normalized = actual.trim().toLowerCase();
  const values = rule.values.map((value) => value.trim().toLowerCase());

  switch (rule.operator) {
    case "equals":
    case "in":
      return values.includes(normalized);
    case "notEquals":
      return !values.includes(normalized);
    case "contains":
      return values.some((value) => normalized.includes(value));
    default:
      return false;
  }
}

export function resolveVariation(
  flag: IFlag,
  user: EvalUser,
): { variationIndex: number; reason: string } {
  if (flag.archived) return { variationIndex: flag.defaultVariationIndex, reason: "archived" };
  if (!flag.on) return { variationIndex: flag.defaultVariationIndex, reason: "off" };

  for (const rule of flag.rules) {
    if (rule.enabled && ruleMatches(rule, user)) {
      return { variationIndex: rule.variationIndex, reason: "targeting-rule" };
    }
  }

  if (flag.rollout.enabled) {
    const bucket = bucketFor(flag.key, user.key);
    if (flag.rollout.percentage > 0 && bucket < flag.rollout.percentage) {
      return { variationIndex: flag.rollout.variationIndex, reason: "rollout" };
    }
    return { variationIndex: flag.defaultVariationIndex, reason: "rollout-fallthrough" };
  }

  return { variationIndex: flag.defaultVariationIndex, reason: "default" };
}

class LocalEvaluationAdapter implements EvaluationAdapter {
  async evaluate(input: EvaluationInput): Promise<EvaluationOutcome> {
    const environment = await Environment.findOne({ sdkKey: input.sdkKey })
      .select("_id project")
      .lean();
    if (!environment) {
      throw new EvaluationError("Unknown SDK key", 401);
    }

    const flag = (await Flag.findOne({
      project: environment.project,
      key: input.flagKey,
    }).lean()) as unknown as IFlag | null;
    if (!flag) {
      throw new EvaluationError("Flag not found for this SDK key", 404);
    }

    const { variationIndex, reason } = resolveVariation(flag, input.user);

    await FlagStat.updateOne(
      { flag: flag._id, environment: environment._id },
      {
        $inc: {
          total: 1,
          [`counts.${variationIndex}`]: 1,
        },
        $push: {
          recent: {
            $each: [
              {
                userKey: input.user.key,
                variationIndex,
                reason,
                at: new Date(),
              },
            ],
            $slice: -20,
          },
        },
        $setOnInsert: {
          flag: flag._id,
          environment: environment._id,
        },
      },
      { upsert: true },
    );

    return { flag, environmentId: environment._id, variationIndex, reason };
  }
}

export const evaluationAdapter: EvaluationAdapter = new LocalEvaluationAdapter();
