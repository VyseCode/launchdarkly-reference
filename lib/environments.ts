import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { Environment } from "@/models/Environment";
import { hasProjectAccess } from "@/lib/access";
import { connectDB } from "@/lib/db";

export function generateSdkKey(): string {
  return `sdk-${randomBytes(12).toString("hex")}`;
}

export async function assertEnvironmentAccess(
  userId: string,
  environmentId: string,
): Promise<Types.ObjectId | null> {
  if (!/^[a-fA-F0-9]{24}$/.test(environmentId)) return null;
  await connectDB();
  const environment = await Environment.findById(environmentId).select("project").lean();
  if (!environment) return null;
  if (!(await hasProjectAccess(userId, environment.project.toString()))) return null;
  return environment._id;
}
