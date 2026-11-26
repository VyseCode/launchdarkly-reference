import { Types } from "mongoose";
import { AuditLog } from "@/models/AuditLog";

type AuditInput = {
  project: Types.ObjectId;
  flag?: Types.ObjectId;
  actor: Types.ObjectId;
  action: string;
  summary: string;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  await AuditLog.create(input);
}
