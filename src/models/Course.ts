import mongoose, { Document, Schema } from "mongoose";

export type CourseType   = "Course" | "Workshop";
export type CourseLevel  = "Beginner" | "Intermediate" | "Advanced";
export type CourseStatus = "Active" | "Closed" | "Draft";
export type CourseMode   = "Online" | "Offline";

export interface ICourse extends Document {
  title: string;
  category: string;
  description: string;
  provider: string;
  instructor: string;
  type: CourseType;
  level: CourseLevel;
  duration: string;
  maxStudents: number;
  status: CourseStatus;
  thumbnail?: string;
  enrolled: number;
  rating: number;
  certificate: boolean;
  price: number;
  originalPrice: number;
  discount: number;
  discountValidTill?: Date;
  startDate?: Date;
  endDate?: Date;
  mode?: CourseMode;
  link?: string;
  whatYoullLearn: string[];
  requirements: string[];
  skills: string[];
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title:       { type: String, required: true, trim: true },
    category:    { type: String, default: "General", trim: true },
    description: { type: String, default: "" },
    provider:    { type: String, required: true, trim: true },
    instructor:  { type: String, required: true, trim: true },
    type:        { type: String, enum: ["Course", "Workshop"], required: true },
    level:       { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
    duration:    { type: String, required: true },
    maxStudents: { type: Number, required: true, min: 1 },
    status:      { type: String, enum: ["Active", "Closed", "Draft"], default: "Active" },
    thumbnail:   { type: String, default: "" },
    enrolled:    { type: Number, default: 0 },
    rating:      { type: Number, default: 0, min: 0, max: 5 },
    certificate: { type: Boolean, default: false },
    price:       { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },
    discount:    { type: Number, default: 0, min: 0, max: 100 },
    discountValidTill: { type: Date },
    startDate: { type: Date },
    endDate:   { type: Date },
    mode:      { type: String, enum: ["Online", "Offline"], default: "Online" },
    link:      { type: String, default: "" },
    whatYoullLearn: { type: [String], default: [] },
    requirements:   { type: [String], default: [] },
    skills:         { type: [String], default: [] },
    isFeatured:     { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<ICourse>("Course", courseSchema);
