import mongoose, { Document } from "mongoose";
export type SkillTestStatus = "Active" | "Draft" | "Closed";
export interface ISkillTest extends Document {
    title: string;
    description: string;
    course: mongoose.Types.ObjectId;
    status: SkillTestStatus;
    duration: string;
    passingScore: number;
    attempts: number;
    passRate: number;
    averageScore: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ISkillTest, {}, {}, {}, mongoose.Document<unknown, {}, ISkillTest, {}, {}> & ISkillTest & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=SkillTest.d.ts.map