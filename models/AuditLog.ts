import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IAuditLog {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  flag?: Types.ObjectId;
  actor: Types.ObjectId;
  action: string;
  summary: string;
  createdAt: Date;
  updatedAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    flag: { type: Schema.Types.ObjectId, ref: "Flag", index: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, maxlength: 60 },
    summary: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true },
);

auditLogSchema.index({ project: 1, createdAt: -1 });
auditLogSchema.index({ flag: 1, createdAt: -1 });

export const AuditLog: Model<IAuditLog> =
  (models.AuditLog as Model<IAuditLog>) ||
  model<IAuditLog>("AuditLog", auditLogSchema);
