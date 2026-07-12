import mongoose, { Schema, Document } from "mongoose";

export interface IPasswordResetOtp extends Document {
  email: string;
  otp: string;
  createdAt: Date;
}

const PasswordResetOtpSchema = new Schema<IPasswordResetOtp>({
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
    expires: 600, // Expires after 10 minutes (600 seconds)
  },
});

export default mongoose.model<IPasswordResetOtp>("PasswordResetOtp", PasswordResetOtpSchema);
