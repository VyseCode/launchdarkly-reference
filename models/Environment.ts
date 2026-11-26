import { Schema, model, models, type Model, type Types } from "mongoose";

export type EnvironmentName = "development" | "staging" | "production";

export interface IEnvironment {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  name: EnvironmentName;
  label: string;
  sdkKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const environmentSchema = new Schema<IEnvironment>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    name: {
      type: String,
      enum: ["development", "staging", "production"],
      required: true,
    },
    label: { type: String, default: "", maxlength: 80 },
    sdkKey: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

environmentSchema.index({ project: 1, name: 1 }, { unique: true });

export const Environment: Model<IEnvironment> =
  (models.Environment as Model<IEnvironment>) ||
  model<IEnvironment>("Environment", environmentSchema);
