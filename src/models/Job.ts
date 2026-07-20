import mongoose, { Document, Schema } from "mongoose";

export type JobStatus = "Active" | "Closed" | "Draft" | "Pending";
export type JobType = "Full-time" | "Part-time" | "Contract" | "Internship" | "Freelance" | "Remote";
export type WorkMode = "On-site" | "Remote" | "Hybrid";

export interface IJob extends Document {
  title: string;
  company: string;
  location: string;
  salary: string;
  jobType: JobType;
  category: string;
  department?: string;
  placementLocation: string;
  country: string;
  description: string;
  requirements: string[];
  responsibilities?: string[];
  niceToHave?: string[];
  skills?: string[];
  benefits?: string[];
  workMode?: WorkMode;
  employmentLevel?: string;
  minExperience?: number;
  maxExperience?: number;
  experience?: string;
  education?: string;
  medicalOwnership?: string;
  medicalFacilityType?: string;
  medicalAcademicStatus?: string;
  startDate?: Date;
  endDate?: Date;
  status: JobStatus;
  applications: number;
  views: number;
  postedBy?: mongoose.Types.ObjectId;
  organization?: mongoose.Types.ObjectId;
  isDirectPost: boolean;   // true = bypassed admin approval (directJobpost agency)
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    salary: { type: String, default: "" },
    jobType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship", "Freelance", "Remote"],
      required: true,
    },
    category: { type: String, required: true, trim: true },
    department: { type: String, trim: true },
    placementLocation: { 
      type: String, 
      enum: ["Institution", "Site", "Workingplace", "Clinic", "Home", "Medical"],
      required: true
    },
    country: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    requirements: [{ type: String, required: true }],
    responsibilities: [{ type: String }],
    niceToHave: [{ type: String }],
    skills: [{ type: String }],
    benefits: [{ type: String }],
    workMode: { type: String, enum: ["On-site", "Remote", "Hybrid"] },
    employmentLevel: { type: String },
    minExperience: { type: Number, default: 0 },
    maxExperience: { type: Number, default: 0 },
    experience: { type: String },
    education: { type: String },
    medicalOwnership: { type: String },
    medicalFacilityType: { type: String },
    medicalAcademicStatus: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    status: {
      type: String,
      enum: ["Active", "Closed", "Draft", "Pending"],
      default: "Draft",
    },
    applications: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    postedBy: { type: Schema.Types.ObjectId, ref: "User" },
    organization: { type: Schema.Types.ObjectId, ref: "AgencyProfile" },
    isDirectPost: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export function formatExperience(min: number, max: number): string {
  if (min === 0 && max === 0) return "Fresher";
  if (min === max) return `${min} ${min === 1 ? "Year" : "Years"}`;
  return `${min}-${max} Years`;
}

jobSchema.pre("save", function (next) {
  if (this.minExperience !== undefined && this.maxExperience !== undefined) {
    this.experience = formatExperience(this.minExperience, this.maxExperience);
  }
  next();
});

export default mongoose.model<IJob>("Job", jobSchema);

