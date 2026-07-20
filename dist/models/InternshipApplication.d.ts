import mongoose, { Document } from "mongoose";
export type InternshipApplicationStatus = "Applied" | "Pending Payment" | "Registered" | "Shortlisted" | "Rejected" | "Completed";
export type WaiverStatus = "Pending" | "Approved" | "Rejected";
export interface IInternshipApplication extends Document {
    internshipId: mongoose.Types.ObjectId;
    studentId: mongoose.Types.ObjectId;
    applicantName: string;
    email: string;
    phone: string;
    university: string;
    graduationYear: string;
    resumeUrl: string;
    coverLetter?: string;
    status: InternshipApplicationStatus;
    originalFee: number;
    finalFee: number;
    waiverRequest?: {
        requested: boolean;
        reason: string;
        status: WaiverStatus;
        requestedAt?: Date;
        reviewedAt?: Date;
        reducedFee: number;
        adminComments?: string;
    };
    paymentId?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IInternshipApplication, {}, {}, {}, mongoose.Document<unknown, {}, IInternshipApplication, {}, {}> & IInternshipApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=InternshipApplication.d.ts.map