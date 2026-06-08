import mongoose, { Document } from "mongoose";
export type LessonType = "Video" | "PDF" | "Assessment";
export interface ICourseLesson extends Document {
    courseId: mongoose.Types.ObjectId;
    moduleId: mongoose.Types.ObjectId;
    title: string;
    type: LessonType;
    duration: string;
    url: string;
    resourceType: string;
    passingScore: string;
    description: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICourseLesson, {}, {}, {}, mongoose.Document<unknown, {}, ICourseLesson, {}, {}> & ICourseLesson & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=CourseLesson.d.ts.map