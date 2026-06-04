import mongoose, { Document, Schema } from "mongoose";

export type AssignedTestStatus = "Assigned" | "Started" | "Completed";

export interface IAssignedTest extends Document {
  testId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  assignedAt: Date;
  status: AssignedTestStatus;
  completedAt?: Date;
  resultId?: mongoose.Types.ObjectId;
  retakeRequested?: boolean;
}

const assignedTestSchema = new Schema<IAssignedTest>(
  {
    testId:     { type: Schema.Types.ObjectId, ref: "SkillTest", required: true, index: true },
    studentId:  { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    courseId:   { type: Schema.Types.ObjectId, ref: "Course", required: true },
    assignedAt: { type: Date, default: Date.now },
    status:     { type: String, enum: ["Assigned", "Started", "Completed"], default: "Assigned" },
    completedAt: { type: Date },
    resultId:   { type: Schema.Types.ObjectId, ref: "SkillResult" },
    retakeRequested: { type: Boolean, default: false },
  },
  { timestamps: true }
);

assignedTestSchema.index({ testId: 1, studentId: 1 }, { unique: true });

export default mongoose.model<IAssignedTest>("AssignedTest", assignedTestSchema);
