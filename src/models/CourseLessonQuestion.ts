import mongoose, { Document, Schema } from "mongoose";

export interface ICourseLessonQuestion extends Document {
  lessonId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  question: string;
  options: { a: string; b: string; c: string; d: string };
  correctAnswer: "A" | "B" | "C" | "D";
  explanation?: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ICourseLessonQuestion>(
  {
    lessonId:      { type: Schema.Types.ObjectId, ref: "CourseLesson", required: true, index: true },
    courseId:      { type: Schema.Types.ObjectId, ref: "Course",       required: true, index: true },
    question:      { type: String, required: true, trim: true },
    options: {
      a: { type: String, required: true },
      b: { type: String, required: true },
      c: { type: String, required: true },
      d: { type: String, required: true },
    },
    correctAnswer: { type: String, enum: ["A", "B", "C", "D"], required: true },
    explanation:   { type: String, default: "" },
    order:         { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<ICourseLessonQuestion>("CourseLessonQuestion", schema);
