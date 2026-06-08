import mongoose, { Document } from "mongoose";
export type AssignedTestStatus = "Assigned" | "Started" | "Completed";
export interface IAssignedTest extends Document {
    testId: mongoose.Types.ObjectId;
    studentId: mongoose.Types.ObjectId;
    courseId: mongoose.Types.ObjectId;
    assignedAt: Date;
    status: AssignedTestStatus;
    completedAt?: Date;
    resultId?: mongoose.Types.ObjectId;
    retakeRequested?: boolean;
}
declare const _default: mongoose.Model<IAssignedTest, {}, {}, {}, mongoose.Document<unknown, {}, IAssignedTest, {}, {}> & IAssignedTest & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=AssignedTest.d.ts.map