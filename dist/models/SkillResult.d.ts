import mongoose, { Document } from "mongoose";
export interface ISkillResult extends Document {
    testId: mongoose.Types.ObjectId;
    studentId: mongoose.Types.ObjectId;
    score: number;
    grade: string;
    correctAnswers: number;
    totalQuestions: number;
    duration: string;
    status: "Passed" | "Failed";
    violations?: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISkillResult, {}, {}, {}, mongoose.Document<unknown, {}, ISkillResult, {}, {}> & ISkillResult & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=SkillResult.d.ts.map