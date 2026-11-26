import { Types } from "mongoose";
import { accessibleProjectIds } from "@/lib/access";
import { connectDB } from "@/lib/db";
import { Flag, type IFlag } from "@/models/Flag";

export async function getOwnedFlag(
  userId: string,
  flagId: string,
): Promise<IFlag | null> {
  if (!Types.ObjectId.isValid(flagId)) return null;
  await connectDB();
  const allowed = await accessibleProjectIds(userId);
  const flag = await Flag.findOne({
    _id: new Types.ObjectId(flagId),
    project: { $in: allowed },
  }).lean();
  return flag as unknown as IFlag | null;
}

export function flagToInput(flag: IFlag) {
  return {
    projectId: flag.project.toString(),
    key: flag.key,
    name: flag.name,
    description: flag.description ?? "",
    type: flag.type,
    variations: flag.variations.map((variation) => ({
      name: variation.name,
      value: variation.value,
    })),
    defaultVariationIndex: flag.defaultVariationIndex,
    on: flag.on,
    archived: flag.archived,
    tags: flag.tags ?? [],
    rules: flag.rules.map((rule) => ({
      id: rule._id.toString(),
      attribute: rule.attribute,
      operator: rule.operator,
      values: rule.values,
      variationIndex: rule.variationIndex,
      enabled: rule.enabled,
    })),
    rollout: {
      enabled: flag.rollout?.enabled ?? false,
      percentage: flag.rollout?.percentage ?? 0,
      variationIndex: flag.rollout?.variationIndex ?? 0,
    },
  };
}

export function toStoredRules(rules: Array<{ id?: string; attribute: IFlag["rules"][number]["attribute"]; operator: IFlag["rules"][number]["operator"]; values: string[]; variationIndex: number; enabled: boolean }>) {
  return rules.map((rule) => ({
    ...(rule.id && Types.ObjectId.isValid(rule.id) ? { _id: new Types.ObjectId(rule.id) } : {}),
    attribute: rule.attribute,
    operator: rule.operator,
    values: rule.values,
    variationIndex: rule.variationIndex,
    enabled: rule.enabled,
  }));
}
