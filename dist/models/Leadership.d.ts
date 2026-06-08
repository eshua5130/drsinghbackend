import mongoose, { Document } from "mongoose";
export interface ILeadership extends Document {
    name: string;
    role: string;
    image?: string;
    bio: string;
    linkedin?: string;
    twitter?: string;
    email?: string;
    order: number;
    status: "Active" | "Inactive";
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ILeadership, {}, {}, {}, mongoose.Document<unknown, {}, ILeadership, {}, {}> & ILeadership & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Leadership.d.ts.map