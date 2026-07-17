import mongoose, { Document } from "mongoose";
export type PaymentStatus = "pending" | "verified" | "failed" | "refunded";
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
    billingDetails?: {
        name: string;
        email: string;
        phone: string;
        address: string;
    };
    refundStatus?: "none" | "requested" | "rejected";
    refundRequestReason?: string;
    refundRejectReason?: string;
    refundAccountDetails?: string;
    refundUtrNumber?: string;
    refundReason?: string;
    refundDate?: Date;
    rejectionReason?: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IPayment, {}, {}, {}, mongoose.Document<unknown, {}, IPayment, {}, {}> & IPayment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Payment.d.ts.map