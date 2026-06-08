import mongoose, { Document } from "mongoose";
export interface IStudentActivity extends Document {
    studentId: mongoose.Types.ObjectId;
    text: string;
    createdAt: Date;
}
declare const _default: mongoose.Model<IStudentActivity, {}, {}, {}, mongoose.Document<unknown, {}, IStudentActivity, {}, {}> & IStudentActivity & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=StudentActivity.d.ts.map