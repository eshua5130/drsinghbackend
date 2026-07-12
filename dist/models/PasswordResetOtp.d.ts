import mongoose, { Document } from "mongoose";
export interface IPasswordResetOtp extends Document {
    email: string;
    otp: string;
    createdAt: Date;
}
declare const _default: mongoose.Model<IPasswordResetOtp, {}, {}, {}, mongoose.Document<unknown, {}, IPasswordResetOtp, {}, {}> & IPasswordResetOtp & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=PasswordResetOtp.d.ts.map