import mongoose, { Document, Schema } from "mongoose";

export interface ICertificate extends Document {
  studentId: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  enrollmentId: mongoose.Types.ObjectId;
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
    courseId:     { type: Schema.Types.ObjectId, ref: "Course",     required: true },
    enrollmentId: { type: Schema.Types.ObjectId, ref: "Enrollment", required: true, unique: true },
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
