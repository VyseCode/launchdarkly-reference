import { z } from "zod";
import { valueMatchesType } from "@/models/Flag";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid id");
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,63}$/, "Use lowercase letters, numbers and hyphens");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2, "Give the project a name").max(100),
  key: slug,
  description: z.string().trim().max(500).default(""),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const environmentCreateSchema = z.object({
  name: z.enum(["development", "staging", "production"]),
  label: z.string().trim().max(80).default(""),
});

const variationSchema = z.object({
  name: z.string().trim().min(1, "Name each variation").max(60),
  value: z.unknown(),
});

export const ruleSchema = z.object({
  id: z.string().optional(),
  attribute: z.enum(["email", "country", "plan"]),
  operator: z.enum(["equals", "notEquals", "in", "contains"]),
  values: z.array(z.string().trim().min(1)).min(1, "Add at least one value").max(20),
  variationIndex: z.number().int().min(0),
  enabled: z.boolean().default(true),
});

export const rolloutSchema = z.object({
  enabled: z.boolean(),
  percentage: z
    .number()
    .min(0, "Percentage cannot be negative")
    .max(100, "Percentage cannot exceed 100"),
  variationIndex: z.number().int().min(0),
});

const flagFields = {
  projectId: objectId,
  key: slug,
  name: z.string().trim().min(2, "Give the flag a name").max(120),
  description: z.string().trim().max(1000).default(""),
  type: z.enum(["boolean", "string", "number", "json"]),
  variations: z.array(variationSchema).min(2, "Add at least two variations").max(8),
  defaultVariationIndex: z.number().int().min(0).default(0),
  on: z.boolean().default(false),
  archived: z.boolean().default(false),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  rules: z.array(ruleSchema).max(20).default([]),
  rollout: rolloutSchema.default({ enabled: false, percentage: 0, variationIndex: 0 }),
};

export const flagInputSchema = z.object(flagFields).superRefine((data, ctx) => {
  if (data.defaultVariationIndex >= data.variations.length) {
    ctx.addIssue({
      code: "custom",
      path: ["defaultVariationIndex"],
      message: "Default variation must point to an existing variation",
    });
  }
  data.variations.forEach((variation, index) => {
    if (!valueMatchesType(data.type, variation.value)) {
      ctx.addIssue({
        code: "custom",
        path: ["variations", index, "value"],
        message: `Value must be a ${data.type}`,
      });
    }
  });
  data.rules.forEach((rule, index) => {
    if (rule.variationIndex >= data.variations.length) {
      ctx.addIssue({
        code: "custom",
        path: ["rules", index, "variationIndex"],
        message: "Rule variation must point to an existing variation",
      });
    }
  });
  if (data.rollout.variationIndex >= data.variations.length) {
    ctx.addIssue({
      code: "custom",
      path: ["rollout", "variationIndex"],
      message: "Rollout variation must point to an existing variation",
    });
  }
});

export const flagPatchSchema = z.object(flagFields).partial();

export const rulesUpdateSchema = z.object({
  rules: z.array(ruleSchema).max(20),
});

export const toggleSchema = z.object({ on: z.boolean() });

export const evaluateSchema = z.object({
  sdkKey: z.string().trim().min(1, "SDK key is required"),
  flagKey: z.string().trim().min(1, "Flag key is required").max(64),
  user: z.object({
    key: z.string().trim().min(1, "User key is required").max(200),
    email: z.string().trim().max(200).optional(),
    country: z.string().trim().max(80).optional(),
    plan: z.string().trim().max(80).optional(),
  }).passthrough(),
});

export { objectId };
