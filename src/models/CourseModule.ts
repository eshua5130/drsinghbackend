import mongoose, { Document, Schema } from "mongoose";

export interface ICourseModule extends Document {
  courseId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  duration: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const courseModuleSchema = new Schema<ICourseModule>(
  {
    courseId:    { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    duration:    { type: String, default: "" },
    order:       { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<ICourseModule>("CourseModule", courseModuleSchema);
