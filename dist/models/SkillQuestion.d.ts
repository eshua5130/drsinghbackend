import mongoose, { Document } from "mongoose";
export interface ISkillQuestion extends Document {
    testId: mongoose.Types.ObjectId;
    question: string;
    options: {
        a: string;
        b: string;
        c: string;
        d: string;
    };
    correctAnswer: "A" | "B" | "C" | "D";
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISkillQuestion, {}, {}, {}, mongoose.Document<unknown, {}, ISkillQuestion, {}, {}> & ISkillQuestion & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=SkillQuestion.d.ts.map