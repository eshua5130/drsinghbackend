import mongoose, { Document, Schema } from "mongoose";

export interface ICertificate extends Document {
  studentId: mongoose.Types.ObjectId;
  referenceType: "Course" | "Internship";
  courseId?: mongoose.Types.ObjectId;
  enrollmentId?: mongoose.Types.ObjectId;
  internshipId?: mongoose.Types.ObjectId;
  applicationId?: mongoose.Types.ObjectId;
  certificateNo: string;
  issuedAt: Date;
  validityDate?: Date | null;
  courseDirector?: string;
  issuedBy: mongoose.Types.ObjectId;
  score?: number;
  grade?: string;
  courseName: string;
  studentName: string;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificate>(
  {
    studentId:    { type: Schema.Types.ObjectId, ref: "User",       required: true, index: true },
    referenceType: { type: String, enum: ["Course", "Internship"], default: "Course" },
    courseId:     { type: Schema.Types.ObjectId, ref: "Course" },
    enrollmentId: { type: Schema.Types.ObjectId, ref: "Enrollment" },
    internshipId: { type: Schema.Types.ObjectId, ref: "Internship" },
    applicationId: { type: Schema.Types.ObjectId, ref: "InternshipApplication" },
    certificateNo: { type: String, required: true, unique: true },
    issuedAt:     { type: Date, default: Date.now },
    validityDate: { type: Date, default: null },
    courseDirector: { type: String, default: "" },
    issuedBy:     { type: Schema.Types.ObjectId, ref: "User",       required: true },
    score:        { type: Number, default: null },
    grade:        { type: String, default: null },
    courseName:   { type: String, required: true },
    studentName:  { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<ICertificate>("Certificate", CertificateSchema);
