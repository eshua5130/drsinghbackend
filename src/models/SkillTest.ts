import mongoose, { Document, Schema } from "mongoose";

export type SkillTestStatus = "Active" | "Draft" | "Closed";

export interface ISkillTest extends Document {
  title: string;
  description: string;
  course: mongoose.Types.ObjectId;
  status: SkillTestStatus;
  duration: string;
  passingScore: number;
  attempts: number;
  passRate: number;
  averageScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const skillTestSchema = new Schema<ISkillTest>(
  {
    title:        { type: String, required: true, trim: true },
    description:  { type: String, default: "" },
    course:       { type: Schema.Types.ObjectId, ref: "Course", required: true },
    status:       { type: String, enum: ["Active", "Draft", "Closed"], default: "Draft" },
    duration:     { type: String, required: true },
    passingScore: { type: Number, default: 70 },
    attempts:     { type: Number, default: 0 },
    passRate:     { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<ISkillTest>("SkillTest", skillTestSchema);
