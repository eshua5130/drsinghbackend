import mongoose, { Document, Schema } from "mongoose";

export type LessonType = "Video" | "PDF" | "Assessment";

export interface ICourseLesson extends Document {
  courseId: mongoose.Types.ObjectId;
  moduleId: mongoose.Types.ObjectId;
  title: string;
  type: LessonType;
  duration: string;
  url: string;
  resourceType: string;
  passingScore: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const courseLessonSchema = new Schema<ICourseLesson>(
  {
    courseId:     { type: Schema.Types.ObjectId, ref: "Course",       required: true, index: true },
    moduleId:     { type: Schema.Types.ObjectId, ref: "CourseModule", required: true, index: true },
    title:        { type: String, required: true, trim: true },
    type:         { type: String, enum: ["Video", "PDF", "Assessment"], required: true },
    duration:     { type: String, default: "" },
    url:          { type: String, default: "" },
    resourceType: { type: String, default: "" },
    passingScore: { type: String, default: "" },
    description:  { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model<ICourseLesson>("CourseLesson", courseLessonSchema);
