import mongoose, { Document, Schema } from "mongoose";

export interface ISkillQuestion extends Document {
  testId: mongoose.Types.ObjectId;
  question: string;
  options: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  correctAnswer: "A" | "B" | "C" | "D";
  createdAt: Date;
  updatedAt: Date;
}

const skillQuestionSchema = new Schema<ISkillQuestion>(
  {
    testId:   { type: Schema.Types.ObjectId, ref: "SkillTest", required: true, index: true },
    question: { type: String, required: true },
    options: {
      a: { type: String, required: true },
      b: { type: String, required: true },
      c: { type: String, required: true },
      d: { type: String, required: true },
    },
    correctAnswer: { type: String, enum: ["A", "B", "C", "D"], required: true },
  },
  { timestamps: true }
);

export default mongoose.model<ISkillQuestion>("SkillQuestion", skillQuestionSchema);
