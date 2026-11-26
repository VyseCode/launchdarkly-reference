import { Schema, model, models, type Model, type Types } from "mongoose";

export type FlagType = "boolean" | "string" | "number" | "json";
export type RuleAttribute = "email" | "country" | "plan";
export type RuleOperator = "equals" | "notEquals" | "in" | "contains";

export interface IVariation {
  _id: Types.ObjectId;
  name: string;
  value: unknown;
}

export interface ITargetingRule {
  _id: Types.ObjectId;
  attribute: RuleAttribute;
  operator: RuleOperator;
  values: string[];
  variationIndex: number;
  enabled: boolean;
}

export interface IRollout {
  enabled: boolean;
  percentage: number;
  variationIndex: number;
}

export interface IFlag {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  key: string;
  name: string;
  description: string;
  type: FlagType;
  variations: IVariation[];
  defaultVariationIndex: number;
  on: boolean;
  archived: boolean;
  tags: string[];
  rules: ITargetingRule[];
  rollout: IRollout;
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export function valueMatchesType(type: FlagType, value: unknown): boolean {
  switch (type) {
    case "boolean":
      return typeof value === "boolean";
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "json":
      return typeof value === "object" && value !== null;
    default:
      return false;
  }
}

type VariationValidatorContext = { parent?: { type?: FlagType } };

const variationSchema = new Schema<IVariation>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    value: {
      type: Schema.Types.Mixed,
      required: true,
      validate: {
        validator: function (this: VariationValidatorContext, value: unknown) {
          const type = this.parent?.type;
          return type ? valueMatchesType(type, value) : true;
        },
        message: "Variation value does not match the flag type",
      },
    },
  },
  { _id: true },
);

const ruleSchema = new Schema<ITargetingRule>(
  {
    attribute: {
      type: String,
      enum: ["email", "country", "plan"],
      required: true,
    },
    operator: {
      type: String,
      enum: ["equals", "notEquals", "in", "contains"],
      required: true,
    },
    values: { type: [String], required: true, default: [] },
    variationIndex: { type: Number, required: true, min: 0 },
    enabled: { type: Boolean, default: true },
  },
  { _id: true },
);

const rolloutSchema = new Schema<IRollout>(
  {
    enabled: { type: Boolean, default: false },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
    variationIndex: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const flagSchema = new Schema<IFlag>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9][a-z0-9-]{1,63}$/,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 1000 },
    type: {
      type: String,
      enum: ["boolean", "string", "number", "json"],
      required: true,
    },
    variations: { type: [variationSchema], required: true },
    defaultVariationIndex: { type: Number, default: 0, min: 0 },
    on: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    rules: { type: [ruleSchema], default: [] },
    rollout: { type: rolloutSchema, default: () => ({}) },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

flagSchema.index({ project: 1, key: 1 }, { unique: true });
flagSchema.index({ project: 1, archived: 1, updatedAt: -1 });
flagSchema.index({ project: 1, tags: 1 });
flagSchema.index({ name: "text", key: "text", description: "text" });

export const Flag: Model<IFlag> =
  (models.Flag as Model<IFlag>) || model<IFlag>("Flag", flagSchema);
