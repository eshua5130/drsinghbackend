import mongoose, { Document, Schema } from "mongoose";

export interface IStudentProfile extends Document {
  user: mongoose.Types.ObjectId;
  phone?: string;
  college?: string;
  course?: string;
  year?: string;
  skills: string[];
  bio?: string;
  avatar?: string;
  enrolledCourses: mongoose.Types.ObjectId[];
  enrolledWorkshops: mongoose.Types.ObjectId[];
}

const StudentProfileSchema = new Schema<IStudentProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    phone: { type: String },
    college: { type: String },
    course: { type: String },
    year: { type: String },
    skills: { type: [String], default: [] },
    bio: { type: String },
    avatar: { type: String },
    enrolledCourses: [{ type: Schema.Types.ObjectId, ref: "Course" }],
    enrolledWorkshops: [{ type: Schema.Types.ObjectId, ref: "Workshop" }],
  },
  { timestamps: true }
);

export default mongoose.model<IStudentProfile>("StudentProfile", StudentProfileSchema);
