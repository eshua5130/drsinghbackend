import mongoose, { Document } from "mongoose";
export type EnrollmentStatus = "On Track" | "Needs Attention" | "Completed" | "Pending Waiver" | "Pending Payment";
export interface IEnrollment extends Document {
    courseId: mongoose.Types.ObjectId;
    studentId: mongoose.Types.ObjectId;
    enrolledDate: Date;
    progress: number;
    status: EnrollmentStatus;
    completedLessons: mongoose.Types.ObjectId[];
    lastAccessedLesson?: mongoose.Types.ObjectId;
    rating?: number;
    ratingComment?: string;
    ratingDate?: Date;
    waiverRequest?: {
        requested: boolean;
        reason: string;
        status: "Pending" | "Approved" | "Rejected";
        requestedAt?: Date;
        reviewedAt?: Date;
        reducedFee: number;
        adminComments?: string;
    };
    originalPrice?: number;
    finalPrice?: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IEnrollment, {}, {}, {}, mongoose.Document<unknown, {}, IEnrollment, {}, {}> & IEnrollment & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Enrollment.d.ts.map