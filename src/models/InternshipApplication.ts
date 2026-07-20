import mongoose, { Document, Schema } from "mongoose";

export type InternshipApplicationStatus = "Applied" | "Pending Payment" | "Registered" | "Shortlisted" | "Rejected" | "Completed";
export type WaiverStatus = "Pending" | "Approved" | "Rejected";

export interface IInternshipApplication extends Document {
  internshipId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  applicantName: string;
  email: string;
  phone: string;
  university: string;
  graduationYear: string;
  resumeUrl: string;
  coverLetter?: string;
  status: InternshipApplicationStatus;
  originalFee: number;
  finalFee: number;
  waiverRequest?: {
    requested: boolean;
    reason: string;
    status: WaiverStatus;
    requestedAt?: Date;
    reviewedAt?: Date;
    reducedFee: number;
    adminComments?: string;
  };
  paymentId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const internshipApplicationSchema = new Schema<IInternshipApplication>(
  {
    internshipId:   { type: Schema.Types.ObjectId, ref: "Internship", required: true, index: true },
    studentId:      { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    applicantName:  { type: String, required: true, trim: true },
    email:          { type: String, required: true, lowercase: true, trim: true },
    phone:          { type: String, required: true, trim: true },
    university:     { type: String, required: true, trim: true },
    graduationYear: { type: String, required: true, trim: true },
    resumeUrl:      { type: String, required: true },
    coverLetter:    { type: String, default: "" },
    status: {
      type: String,
      enum: ["Applied", "Pending Payment", "Registered", "Shortlisted", "Rejected", "Completed"],
      default: "Applied",
    },
    originalFee:    { type: Number, required: true, min: 0 },
    finalFee:       { type: Number, required: true, min: 0 },
    waiverRequest: {
      requested:    { type: Boolean, default: false },
      reason:       { type: String, default: "" },
      status:       { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
      requestedAt:  { type: Date },
      reviewedAt:   { type: Date },
      reducedFee:   { type: Number, default: 0, min: 0 },
      adminComments: { type: String, default: "" },
    },
    paymentId:      { type: Schema.Types.ObjectId, ref: "Payment", default: null },
  },
  { timestamps: true }
);

internshipApplicationSchema.index({ internshipId: 1, studentId: 1 }, { unique: true });

export default mongoose.model<IInternshipApplication>("InternshipApplication", internshipApplicationSchema);
