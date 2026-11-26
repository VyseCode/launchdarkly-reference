export type FlagType = "boolean" | "string" | "number" | "json";
export type FlagStatus = "on" | "off" | "archived";
export type RuleAttribute = "email" | "country" | "plan";
export type RuleOperator = "equals" | "notEquals" | "in" | "contains";

export interface VariationDTO {
  id: string;
  name: string;
  value: unknown;
}

export interface RuleDTO {
  id: string;
  attribute: RuleAttribute;
  operator: RuleOperator;
  values: string[];
  variationIndex: number;
  enabled: boolean;
}

export interface RolloutDTO {
  enabled: boolean;
  percentage: number;
  variationIndex: number;
}

export interface FlagDTO {
  id: string;
  projectId: string;
  projectName: string;
  key: string;
  name: string;
  description: string;
  type: FlagType;
  status: FlagStatus;
  on: boolean;
  archived: boolean;
  variations: VariationDTO[];
  defaultVariationIndex: number;
  tags: string[];
  rules: RuleDTO[];
  rollout: RolloutDTO;
  evaluations: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDTO {
  id: string;
  name: string;
  key: string;
  description: string;
  ownerName: string;
  memberCount: number;
  environmentCount: number;
  flagCount: number;
  createdAt: string;
}

export interface EnvironmentDTO {
  id: string;
  projectId: string;
  name: string;
  label: string;
  sdkKey: string;
  createdAt: string;
}

export interface AuditDTO {
  id: string;
  projectId: string;
  projectName: string;
  flagId: string | null;
  flagName: string;
  actorName: string;
  action: string;
  summary: string;
  createdAt: string;
}

export interface EvalUser {
  key: string;
  email?: string;
  country?: string;
  plan?: string;
}

export interface EvaluationResultDTO {
  flagKey: string;
  variation: unknown;
  variationIndex: number;
  reason: string;
  valueType: FlagType;
}

export interface StatDTO {
  total: number;
  counts: Record<string, number>;
  recent: Array<{
    userKey: string;
    variationIndex: number;
    reason: string;
    at: string;
  }>;
}

export interface DashboardDTO {
  totals: {
    projects: number;
    flags: number;
    activeFlags: number;
    archivedFlags: number;
    evaluations: number;
    changes: number;
  };
  byType: Array<{ type: FlagType; count: number }>;
  topFlags: Array<{ id: string; key: string; name: string; evaluations: number }>;
  recentChanges: AuditDTO[];
  recentEvaluations: StatDTO["recent"];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}
