import { Schema, model, models, type Model, type Types } from "mongoose";

export interface IEvalEvent {
  _id: Types.ObjectId;
  userKey: string;
  variationIndex: number;
  reason: string;
  at: Date;
}

export interface IFlagStat {
  _id: Types.ObjectId;
  flag: Types.ObjectId;
  environment: Types.ObjectId;
  total: number;
  counts: Record<string, number>;
  recent: IEvalEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const evalEventSchema = new Schema<IEvalEvent>(
  {
    userKey: { type: String, required: true, maxlength: 200 },
    variationIndex: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, maxlength: 60 },
    at: { type: Date, default: Date.now },
  },
  { _id: true },
);

const flagStatSchema = new Schema<IFlagStat>(
  {
    flag: {
      type: Schema.Types.ObjectId,
      ref: "Flag",
      required: true,
      index: true,
    },
    environment: {
      type: Schema.Types.ObjectId,
      ref: "Environment",
      required: true,
      index: true,
    },
    total: { type: Number, default: 0, min: 0 },
    counts: { type: Schema.Types.Mixed, default: {} },
    recent: { type: [evalEventSchema], default: [] },
  },
  { timestamps: true },
);

flagStatSchema.index({ flag: 1, environment: 1 }, { unique: true });
flagStatSchema.index({ "recent.at": -1 });

export const FlagStat: Model<IFlagStat> =
  (models.FlagStat as Model<IFlagStat>) ||
  model<IFlagStat>("FlagStat", flagStatSchema);
