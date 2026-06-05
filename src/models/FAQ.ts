import mongoose, { Document, Schema } from "mongoose";

export interface IFAQ extends Document {
  question: string;
  answer: string;
  section: "home" | "job-placement" | "employer" | "skill-development";
  order: number;
  status: "Active" | "Inactive";
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<IFAQ>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true },
    section: {
      type: String,
      enum: ["home", "job-placement", "employer", "skill-development"],
      required: true,
    },
    order: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

export default mongoose.model<IFAQ>("FAQ", faqSchema);
