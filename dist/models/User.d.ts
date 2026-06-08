import mongoose, { Document } from "mongoose";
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
declare const _default: mongoose.Model<IUser, {}, {}, {}, mongoose.Document<unknown, {}, IUser, {}, {}> & IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=User.d.ts.map