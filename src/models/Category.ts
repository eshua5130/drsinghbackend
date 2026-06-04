import mongoose, { Schema, Document } from "mongoose";

export interface ISubsection {
  name: string;
  skills: string[];
}

export interface ICategory extends Document {
  name: string;
  skills: string[];
  subsections: ISubsection[];
  createdAt: Date;
  updatedAt: Date;
}

const SubsectionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
  },
  { _id: false }
);

const CategorySchema: Schema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    skills: [{ type: String, trim: true }],
    subsections: [SubsectionSchema],
  },
  { timestamps: true }
);

export default mongoose.model<ICategory>("Category", CategorySchema);
