import mongoose, { Document } from "mongoose";
export interface ICourseModule extends Document {
    courseId: mongoose.Types.ObjectId;
    title: string;
    description: string;
    duration: string;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICourseModule, {}, {}, {}, mongoose.Document<unknown, {}, ICourseModule, {}, {}> & ICourseModule & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=CourseModule.d.ts.map