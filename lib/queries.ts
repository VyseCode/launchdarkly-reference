import { Types } from "mongoose";
import { Project } from "@/models/Project";
import { Environment } from "@/models/Environment";
import { Flag, type FlagType, type IRollout } from "@/models/Flag";
import { FlagStat } from "@/models/FlagStat";
import { AuditLog } from "@/models/AuditLog";
import { accessibleProjectIds } from "@/lib/access";
import type {
  AuditDTO,
  DashboardDTO,
  EnvironmentDTO,
  FlagDTO,
  FlagStatus,
  Paginated,
  ProjectDTO,
  StatDTO,
} from "@/lib/types";

type LeanProject = {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  owner: Types.ObjectId | { _id: Types.ObjectId; name: string };
  members: Types.ObjectId[];
  createdAt: Date;
};

type LeanFlag = {
  _id: Types.ObjectId;
  project: Types.ObjectId | { _id: Types.ObjectId; name: string };
  key: string;
  name: string;
  description: string;
  type: FlagType;
  variations: Array<{ _id: Types.ObjectId; name: string; value: unknown }>;
  defaultVariationIndex: number;
  on: boolean;
  archived: boolean;
  tags: string[];
  rules: Array<{
    _id: Types.ObjectId;
    attribute: "email" | "country" | "plan";
    operator: "equals" | "notEquals" | "in" | "contains";
    values: string[];
    variationIndex: number;
    enabled: boolean;
  }>;
  rollout: IRollout;
  createdAt: Date;
  updatedAt: Date;
};

type LeanAudit = {
  _id: Types.ObjectId;
  project: Types.ObjectId | { _id: Types.ObjectId; name: string };
  flag?: Types.ObjectId | { _id: Types.ObjectId; name: string };
  actor: Types.ObjectId | { _id: Types.ObjectId; name: string };
  action: string;
  summary: string;
  createdAt: Date;
};

function nameOf(value: LeanFlag["project"] | LeanAudit["actor"] | undefined): string {
  if (value && typeof value === "object" && "name" in value) return value.name;
  return "";
}

function idOf(value: LeanFlag["project"] | undefined): string {
  if (!value) return "";
  if (value instanceof Types.ObjectId) return value.toString();
  return value._id.toString();
}

function escapeRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function numeric(value: string | null | undefined, fallback: number): number {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function evaluationTotals(
  flagIds: Types.ObjectId[],
): Promise<Map<string, number>> {
  if (flagIds.length === 0) return new Map();
  const docs = await FlagStat.find({ flag: { $in: flagIds } })
    .select("flag total")
    .lean();
  const totals = new Map<string, number>();
  for (const doc of docs) {
    const key = doc.flag.toString();
    totals.set(key, (totals.get(key) ?? 0) + doc.total);
  }
  return totals;
}

function toFlagDTO(flag: LeanFlag, evaluations: number): FlagDTO {
  const status: FlagStatus = flag.archived
    ? "archived"
    : flag.on
      ? "on"
      : "off";
  return {
    id: flag._id.toString(),
    projectId: idOf(flag.project),
    projectName: nameOf(flag.project),
    key: flag.key,
    name: flag.name,
    description: flag.description ?? "",
    type: flag.type,
    status,
    on: flag.on,
    archived: flag.archived,
    variations: flag.variations.map((variation) => ({
      id: variation._id.toString(),
      name: variation.name,
      value: variation.value,
    })),
    defaultVariationIndex: flag.defaultVariationIndex,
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
    evaluations,
    createdAt: flag.createdAt.toISOString(),
    updatedAt: flag.updatedAt.toISOString(),
  };
}

function toAuditDTO(audit: LeanAudit): AuditDTO {
  return {
    id: audit._id.toString(),
    projectId: idOf(audit.project),
    projectName: nameOf(audit.project),
    flagId: audit.flag ? idOf(audit.flag) : null,
    flagName: nameOf(audit.flag),
    actorName: nameOf(audit.actor) || "Former member",
    action: audit.action,
    summary: audit.summary,
    createdAt: audit.createdAt.toISOString(),
  };
}

export async function listProjects(
  userId: string,
  options: { q?: string | null; page?: string | null; limit?: string | null; sort?: string | null } = {},
): Promise<Paginated<ProjectDTO>> {
  const page = Math.max(1, Math.floor(numeric(options.page, 1)));
  const limit = Math.min(50, Math.max(1, Math.floor(numeric(options.limit, 10))));
  const filter: Record<string, unknown> = {
    members: new Types.ObjectId(userId),
  };
  if (options.q?.trim()) {
    filter.name = new RegExp(escapeRegex(options.q.trim()), "i");
  }
  const order: Record<string, 1 | -1> =
    options.sort === "name" ? { name: 1 } : { updatedAt: -1 };

  const total = await Project.countDocuments(filter);
  const docs = (await Project.find(filter)
    .populate("owner", "name")
    .sort(order)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean()) as unknown as LeanProject[];

  const ids = docs.map((doc) => doc._id);
  const [envCounts, flagCounts] = await Promise.all([
    Environment.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { project: { $in: ids } } },
      { $group: { _id: "$project", count: { $sum: 1 } } },
    ]),
    Flag.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { project: { $in: ids } } },
      { $group: { _id: "$project", count: { $sum: 1 } } },
    ]),
  ]);
  const envMap = new Map(envCounts.map((row) => [row._id.toString(), row.count]));
  const flagMap = new Map(flagCounts.map((row) => [row._id.toString(), row.count]));

  return {
    items: docs.map<ProjectDTO>((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      key: doc.key,
      description: doc.description ?? "",
      ownerName: nameOf(doc.owner),
      memberCount: (doc.members ?? []).length,
      environmentCount: envMap.get(doc._id.toString()) ?? 0,
      flagCount: flagMap.get(doc._id.toString()) ?? 0,
      createdAt: doc.createdAt.toISOString(),
    })),
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function listFlags(
  userId: string,
  options: {
    q?: string | null;
    status?: string | null;
    type?: string | null;
    projectId?: string | null;
    page?: string | null;
    limit?: string | null;
    sort?: string | null;
    order?: string | null;
  } = {},
): Promise<Paginated<FlagDTO>> {
  const page = Math.max(1, Math.floor(numeric(options.page, 1)));
  const limit = Math.min(50, Math.max(1, Math.floor(numeric(options.limit, 10))));
  const allowed = await accessibleProjectIds(userId);
  const filter: Record<string, unknown> = { project: { $in: allowed } };

  if (options.projectId && Types.ObjectId.isValid(options.projectId)) {
    const requested = options.projectId;
    if (!allowed.some((id) => id.toString() === requested)) {
      return { items: [], page, limit, total: 0, pages: 0 };
    }
    filter.project = new Types.ObjectId(requested);
  }
  if (options.status === "on") filter.on = true;
  if (options.status === "off") filter.on = false;
  if (options.status === "archived") filter.archived = true;
  if (options.status === "active") filter.archived = false;
  if (options.type === "boolean" || options.type === "string" || options.type === "number" || options.type === "json") {
    filter.type = options.type;
  }
  if (options.q?.trim()) {
    const regex = new RegExp(escapeRegex(options.q.trim()), "i");
    filter.$or = [{ name: regex }, { key: regex }, { description: regex }];
  }

  const sortField = ["name", "key", "createdAt"].includes(options.sort ?? "")
    ? (options.sort as string)
    : "updatedAt";
  const sortSpec = {
    [sortField]: options.order === "asc" ? 1 : -1,
  } as Record<string, 1 | -1>;

  const total = await Flag.countDocuments(filter);
  const docs = (await Flag.find(filter)
    .populate("project", "name")
    .sort(sortSpec)
    .skip((page - 1) * limit)
    .limit(limit)
    .lean()) as unknown as LeanFlag[];
  const totals = await evaluationTotals(docs.map((doc) => doc._id));

  return {
    items: docs.map((doc) => toFlagDTO(doc, totals.get(doc._id.toString()) ?? 0)),
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

export async function getFlag(
  userId: string,
  flagId: string,
): Promise<FlagDTO | null> {
  if (!Types.ObjectId.isValid(flagId)) return null;
  const allowed = await accessibleProjectIds(userId);
  const doc = (await Flag.findOne({
    _id: new Types.ObjectId(flagId),
    project: { $in: allowed },
  })
    .populate("project", "name")
    .lean()) as unknown as LeanFlag | null;
  if (!doc) return null;
  const totals = await evaluationTotals([doc._id]);
  return toFlagDTO(doc, totals.get(doc._id.toString()) ?? 0);
}

export async function getEnvironments(
  userId: string,
  projectId: string,
): Promise<EnvironmentDTO[]> {
  if (!Types.ObjectId.isValid(projectId)) return [];
  const allowed = await accessibleProjectIds(userId);
  if (!allowed.some((id) => id.toString() === projectId)) return [];
  const docs = await Environment.find({ project: new Types.ObjectId(projectId) })
    .sort({ name: 1 })
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    projectId: doc.project.toString(),
    name: doc.name,
    label: doc.label ?? "",
    sdkKey: doc.sdkKey,
    createdAt: doc.createdAt.toISOString(),
  }));
}

export async function getAudit(
  userId: string,
  options: { projectId?: string | null; limit?: string | null } = {},
): Promise<AuditDTO[]> {
  const allowed = await accessibleProjectIds(userId);
  const filter: Record<string, unknown> = { project: { $in: allowed } };
  if (options.projectId && Types.ObjectId.isValid(options.projectId)) {
    const requested = options.projectId;
    if (!allowed.some((id) => id.toString() === requested)) return [];
    filter.project = new Types.ObjectId(requested);
  }
  const limit = Math.min(100, Math.max(1, Math.floor(numeric(options.limit, 30))));
  const docs = (await AuditLog.find(filter)
    .populate("project", "name")
    .populate("flag", "name")
    .populate("actor", "name")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()) as unknown as LeanAudit[];
  return docs.map(toAuditDTO);
}

export async function getFlagStats(
  userId: string,
  flagId: string,
  environmentId?: string | null,
): Promise<StatDTO | null> {
  const flag = await getFlag(userId, flagId);
  if (!flag) return null;
  const filter: Record<string, unknown> = { flag: new Types.ObjectId(flagId) };
  if (environmentId && Types.ObjectId.isValid(environmentId)) {
    filter.environment = new Types.ObjectId(environmentId);
  }
  const docs = await FlagStat.find(filter).lean();
  const counts: Record<string, number> = {};
  let total = 0;
  const recent: StatDTO["recent"] = [];
  for (const doc of docs) {
    total += doc.total;
    for (const [index, count] of Object.entries(doc.counts ?? {})) {
      counts[index] = (counts[index] ?? 0) + count;
    }
    for (const event of doc.recent ?? []) {
      recent.push({
        userKey: event.userKey,
        variationIndex: event.variationIndex,
        reason: event.reason,
        at: event.at.toISOString(),
      });
    }
  }
  recent.sort((a, b) => b.at.localeCompare(a.at));
  return { total, counts, recent: recent.slice(0, 20) };
}

export async function getDashboardStats(userId: string): Promise<DashboardDTO> {
  const allowed = await accessibleProjectIds(userId);
  const [flagDocs, auditCount, typeRows, auditDocs] = await Promise.all([
    Flag.find({ project: { $in: allowed } }).select("_id type on archived").lean(),
    AuditLog.countDocuments({ project: { $in: allowed } }),
    Flag.aggregate<{ _id: FlagType; count: number }>([
      { $match: { project: { $in: allowed } } },
      { $group: { _id: "$type", count: { $sum: 1 } } },
    ]),
    AuditLog.find({ project: { $in: allowed } })
      .populate("project", "name")
      .populate("flag", "name")
      .populate("actor", "name")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const flagIds = flagDocs.map((doc) => doc._id);
  const stats = await FlagStat.find({ flag: { $in: flagIds } }).lean();
  const totals = await evaluationTotals(flagIds);
  const topFlags = await Flag.find({ _id: { $in: flagIds } })
    .select("key name")
    .lean();

  const recentEvaluations: StatDTO["recent"] = [];
  for (const doc of stats) {
    for (const event of doc.recent ?? []) {
      recentEvaluations.push({
        userKey: event.userKey,
        variationIndex: event.variationIndex,
        reason: event.reason,
        at: event.at.toISOString(),
      });
    }
  }
  recentEvaluations.sort((a, b) => b.at.localeCompare(a.at));

  return {
    totals: {
      projects: allowed.length,
      flags: flagDocs.length,
      activeFlags: flagDocs.filter((doc) => doc.on && !doc.archived).length,
      archivedFlags: flagDocs.filter((doc) => doc.archived).length,
      evaluations: stats.reduce((sum, doc) => sum + doc.total, 0),
      changes: auditCount,
    },
    byType: typeRows.map((row) => ({ type: row._id, count: row.count })),
    topFlags: topFlags
      .map((doc) => ({
        id: doc._id.toString(),
        key: doc.key,
        name: doc.name,
        evaluations: totals.get(doc._id.toString()) ?? 0,
      }))
      .sort((a, b) => b.evaluations - a.evaluations)
      .slice(0, 5),
    recentChanges: (auditDocs as unknown as LeanAudit[]).map(toAuditDTO),
    recentEvaluations: recentEvaluations.slice(0, 8),
  };
}

export async function allEnvironments(
  userId: string,
): Promise<Array<{ sdkKey: string; name: string; label: string; projectName: string }>> {
  const allowed = await accessibleProjectIds(userId);
  const [projects, environments] = await Promise.all([
    Project.find({ _id: { $in: allowed } }).select("name").lean(),
    Environment.find({ project: { $in: allowed } }).sort({ name: 1 }).lean(),
  ]);
  const names = new Map(projects.map((project) => [project._id.toString(), project.name]));
  return environments.map((environment) => ({
    sdkKey: environment.sdkKey,
    name: environment.name,
    label: environment.label ?? "",
    projectName: names.get(environment.project.toString()) ?? "",
  }));
}

export async function projectSummary(
  userId: string,
  projectId: string,
): Promise<ProjectDTO | null> {
  const result = await listProjects(userId, { limit: "50" });
  return result.items.find((item) => item.id === projectId) ?? null;
}
