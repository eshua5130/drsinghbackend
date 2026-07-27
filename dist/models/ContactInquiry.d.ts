import mongoose, { Document } from "mongoose";
export interface IContactInquiry extends Document {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IContactInquiry, {}, {}, {}, mongoose.Document<unknown, {}, IContactInquiry, {}, {}> & IContactInquiry & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=ContactInquiry.d.ts.map