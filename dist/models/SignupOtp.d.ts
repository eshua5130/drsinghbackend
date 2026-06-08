import mongoose, { Document } from "mongoose";
export interface ISignupOtp extends Document {
    email: string;
    otp: string;
    createdAt: Date;
}
declare const _default: mongoose.Model<ISignupOtp, {}, {}, {}, mongoose.Document<unknown, {}, ISignupOtp, {}, {}> & ISignupOtp & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=SignupOtp.d.ts.map