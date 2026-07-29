import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { UserRole } from "../types";
import type { IRole } from "./Role";

export type UserStatus = "active" | "pending" | "suspended";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  userType: UserRole;
  status: UserStatus;
  username?: string;
  phone?: string;
  adminRole?: string | IRole;
  isEmailVerified?: boolean;
  emailOtp?: string;
  emailOtpExpiry?: Date;
  createdAt: Date;
  updatedAt: Date;
  passwordResetOtp?: string;
  passwordResetOtpExpiry?: Date;
  passwordResetVerified?: boolean;
  directJobpost?: boolean;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    userType: {
      type: String,
      enum: ["admin", "agency", "student", "jobseeker"],
      required: [true, "userType is required"],
    },
    status: {
      type: String,
      enum: ["active", "pending", "suspended"],
      default: "pending",
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    adminRole: {
      type: String,
      ref: "Role",
      default: null,
    },
    directJobpost: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailOtp: { type: String, select: false },
    emailOtpExpiry: { type: Date, select: false },
    passwordResetOtp: { type: String, select: false },
    passwordResetOtpExpiry: { type: Date, select: false },
    passwordResetVerified: { type: Boolean, select: false },
  },
  { timestamps: true }
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model<IUser>("User", UserSchema);
