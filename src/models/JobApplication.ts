import mongoose, { Document, Schema } from "mongoose";

export type ApplicationStatus = "New" | "Shortlisted" | "Rejected";
export type ApplicationSource = "applied" | "auto-matched";

export interface IJobApplication extends Document {
  jobId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;         // reference to the User who applied / matched
  profileId?: mongoose.Types.ObjectId;      // reference to JobseekerProfile
  applicantName: string;
  email: string;
  phone: string;
  role: string;
  skills: string[];
  coverLetter?: string;
  resumeUrl?: string;
  status: ApplicationStatus;
  appliedDate: Date;
  applicationSource: ApplicationSource;     // "applied" = manual, "auto-matched" = system shortlisted
  matchPercentage: number;                  // 0-100 computed match score
}

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    jobId:         { type: Schema.Types.ObjectId, ref: "Job",             required: true, index: true },
    userId:        { type: Schema.Types.ObjectId, ref: "User",            index: true },
    profileId:     { type: Schema.Types.ObjectId, ref: "JobseekerProfile" },
    applicantName: { type: String, required: true, trim: true },
    email:         { type: String, required: true, lowercase: true, trim: true },
    phone:         { type: String, default: "" },
    role:          { type: String, default: "" },
    skills:        [{ type: String }],
    coverLetter:   { type: String, default: "" },
    resumeUrl:     { type: String },
    status: {
      type: String,
      enum: ["New", "Shortlisted", "Rejected"],
      default: "New",
    },
    appliedDate:       { type: Date,    default: Date.now },
    applicationSource: { type: String,  enum: ["applied", "auto-matched"], default: "applied" },
    matchPercentage:   { type: Number,  default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<IJobApplication>("JobApplication", jobApplicationSchema);
