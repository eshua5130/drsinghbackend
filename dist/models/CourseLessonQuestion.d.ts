import mongoose, { Document } from "mongoose";
export interface ICourseLessonQuestion extends Document {
    lessonId: mongoose.Types.ObjectId;
    courseId: mongoose.Types.ObjectId;
    question: string;
    options: {
        a: string;
        b: string;
        c: string;
        d: string;
    };
    correctAnswer: "A" | "B" | "C" | "D";
    explanation?: string;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICourseLessonQuestion, {}, {}, {}, mongoose.Document<unknown, {}, ICourseLessonQuestion, {}, {}> & ICourseLessonQuestion & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=CourseLessonQuestion.d.ts.map