import mongoose, { Document } from "mongoose";
export interface INotification extends Document {
    recipient: mongoose.Types.ObjectId;
    type: "match" | "update" | "view" | "reminder" | "received";
    title: string;
    description: string;
    isUnread: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<INotification, {}, {}, {}, mongoose.Document<unknown, {}, INotification, {}, {}> & INotification & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Notification.d.ts.map