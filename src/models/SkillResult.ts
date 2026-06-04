import mongoose, { Document, Schema } from "mongoose";

export interface ISkillResult extends Document {
  testId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId; // Ref to User/Student
  score: number;
  grade: string;
  correctAnswers: number;
  totalQuestions: number;
  duration: string; // Time taken
  status: "Passed" | "Failed";
  violations?: number;
  createdAt: Date;
  updatedAt: Date;
}

const skillResultSchema = new Schema<ISkillResult>(
  {
    testId:         { type: Schema.Types.ObjectId, ref: "SkillTest", required: true, index: true },
    studentId:      { type: Schema.Types.ObjectId, ref: "User",      required: true, index: true },
    score:          { type: Number, required: true },
    grade:          { type: String, required: true },
    correctAnswers: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    duration:       { type: String, default: "" },
    status:         { type: String, enum: ["Passed", "Failed"], required: true },
    violations:     { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<ISkillResult>("SkillResult", skillResultSchema);
