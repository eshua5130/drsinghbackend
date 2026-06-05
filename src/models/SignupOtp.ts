import mongoose, { Schema, Document } from "mongoose";

export interface ISignupOtp extends Document {
  email: string;
  otp: string;
  createdAt: Date;
}

const SignupOtpSchema = new Schema<ISignupOtp>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  otp: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300, // Document expires and is automatically deleted after 5 minutes
  },
});

export default mongoose.model<ISignupOtp>("SignupOtp", SignupOtpSchema);
