import mongoose, { Document, Schema } from "mongoose";

export interface IStudentActivity extends Document {
  studentId: mongoose.Types.ObjectId;
  text: string;
  createdAt: Date;
}

const studentActivitySchema = new Schema<IStudentActivity>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model<IStudentActivity>("StudentActivity", studentActivitySchema);
