import mongoose, { Document, Schema } from "mongoose";

export interface ILeadership extends Document {
  name: string;
  role: string;
  image?: string;
  bio: string;
  linkedin?: string;
  twitter?: string;
  email?: string;
  order: number;
  status: "Active" | "Inactive";
  createdAt: Date;
  updatedAt: Date;
}

const leadershipSchema = new Schema<ILeadership>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    bio: { type: String, required: true },
    linkedin: { type: String, default: "" },
    twitter: { type: String, default: "" },
    email: { type: String, default: "" },
    order: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

export default mongoose.model<ILeadership>("Leadership", leadershipSchema);
