import mongoose, { Document } from "mongoose";
export interface ICertificate extends Document {
    studentId: mongoose.Types.ObjectId;
    referenceType: "Course" | "Internship";
    courseId?: mongoose.Types.ObjectId;
    enrollmentId?: mongoose.Types.ObjectId;
    internshipId?: mongoose.Types.ObjectId;
    applicationId?: mongoose.Types.ObjectId;
    certificateNo: string;
    issuedAt: Date;
    validityDate?: Date | null;
    courseDirector?: string;
    issuedBy: mongoose.Types.ObjectId;
    score?: number;
    grade?: string;
    courseName: string;
    studentName: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICertificate, {}, {}, {}, mongoose.Document<unknown, {}, ICertificate, {}, {}> & ICertificate & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Certificate.d.ts.map