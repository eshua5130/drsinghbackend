import mongoose, { Document, Schema } from "mongoose";

export type EnrollmentStatus = "On Track" | "Needs Attention" | "Completed";

export interface IEnrollment extends Document {
  courseId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  enrolledDate: Date;
  progress: number;
  status: EnrollmentStatus;
  completedLessons: mongoose.Types.ObjectId[];
  lastAccessedLesson?: mongoose.Types.ObjectId;
  rating?: number;
  ratingComment?: string;
  ratingDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollment>(
  {
    courseId:           { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    studentId:          { type: Schema.Types.ObjectId, ref: "User",   required: true },
    enrolledDate:       { type: Date, default: Date.now },
    progress:           { type: Number, default: 0, min: 0, max: 100 },
    status:             { type: String, enum: ["On Track", "Needs Attention", "Completed"], default: "On Track" },
    completedLessons:   [{ type: Schema.Types.ObjectId, ref: "CourseLesson" }],
    lastAccessedLesson: { type: Schema.Types.ObjectId, ref: "CourseLesson", default: null },
    rating:             { type: Number, min: 1, max: 5 },
    ratingComment:      { type: String, default: "" },
    ratingDate:         { type: Date },
  },
  { timestamps: true }
);

enrollmentSchema.index({ courseId: 1, studentId: 1 }, { unique: true });

export default mongoose.model<IEnrollment>("Enrollment", enrollmentSchema);
