import mongoose, { Document, Schema } from "mongoose";

export type PaymentStatus = "pending" | "verified" | "failed";
export type PaymentType = "registration" | "course" | "internship";

export interface IPayment extends Document {
  user: mongoose.Types.ObjectId;
  amount: number;
  utrNumber: string;
  receiptUrl?: string;
  status: PaymentStatus;
  type: PaymentType;
  courseId?: mongoose.Types.ObjectId;
  internshipId?: mongoose.Types.ObjectId;
  billingDetails?: any;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    user:       { type: Schema.Types.ObjectId, ref: "User", required: true },
    amount:     { type: Number, required: true, default: 1000 },
    utrNumber:  { type: String, required: true, trim: true },
    receiptUrl: { type: String },
    status:     { type: String, enum: ["pending", "verified", "failed"], default: "pending" },
    type:       { type: String, enum: ["registration", "course", "internship"], default: "registration" },
    courseId:   { type: Schema.Types.ObjectId, ref: "Course", default: null },
    internshipId: { type: Schema.Types.ObjectId, ref: "Internship", default: null },
    billingDetails: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export default mongoose.model<IPayment>("Payment", PaymentSchema);
