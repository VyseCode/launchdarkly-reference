import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IProject {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  owner: Types.ObjectId;
  members: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9][a-z0-9-]{1,48}$/,
      unique: true,
    },
    description: { type: String, default: "", maxlength: 500 },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    members: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      default: [],
      index: true,
    },
  },
  { timestamps: true },
);

projectSchema.index({ members: 1, updatedAt: -1 });

export const Project: Model<IProject> =
  (models.Project as Model<IProject>) ||
  model<IProject>("Project", projectSchema);
