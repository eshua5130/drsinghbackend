import mongoose, { Document, Schema } from "mongoose";

export type InternshipStatus = "Pending" | "Active" | "Closed" | "Draft";

export interface IInternship extends Document {
  title: string;
  company: string;
  location: string;
  category: string;
  description: string;
  stipend: string;
  duration: string;
  skills: string[];
  requirements: string[];
  perks?: string[];
  fee: number;
  status: InternshipStatus;
  postedBy?: mongoose.Types.ObjectId;
  organization?: mongoose.Types.ObjectId;
  isDirectPost: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const internshipSchema = new Schema<IInternship>(
  {
    title:        { type: String, required: true, trim: true },
    company:      { type: String, required: true, trim: true },
    location:     { type: String, required: true, trim: true },
    category:     { type: String, default: "Engineering", trim: true },
    description:  { type: String, required: true },
    stipend:      { type: String, required: true, default: "Unpaid" },
    duration:     { type: String, required: true },
    skills:       [{ type: String }],
    requirements: [{ type: String }],
    perks:        [{ type: String }],
    fee:          { type: Number, default: 0, min: 0 },
    status:       {
      type: String,
      enum: ["Pending", "Active", "Closed", "Draft"],
      default: "Pending",
    },
    postedBy:     { type: Schema.Types.ObjectId, ref: "User" },
    organization: { type: Schema.Types.ObjectId, ref: "AgencyProfile" },
    isDirectPost: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<IInternship>("Internship", internshipSchema);
