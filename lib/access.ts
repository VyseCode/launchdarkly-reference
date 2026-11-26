import { Types } from "mongoose";
import { Project } from "@/models/Project";

export async function accessibleProjectIds(
  userId: string,
): Promise<Types.ObjectId[]> {
  if (!Types.ObjectId.isValid(userId)) return [];
  const projects = await Project.find({ members: new Types.ObjectId(userId) })
    .select("_id")
    .lean();
  return projects.map((project) => project._id);
}

export async function hasProjectAccess(
  userId: string,
  projectId: string,
): Promise<boolean> {
  if (!Types.ObjectId.isValid(projectId)) return false;
  const ids = await accessibleProjectIds(userId);
  return ids.some((id) => id.toString() === projectId);
}
