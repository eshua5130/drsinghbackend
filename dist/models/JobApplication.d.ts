import mongoose, { Document } from "mongoose";
export type ApplicationStatus = "New" | "Shortlisted" | "Rejected";
export type ApplicationSource = "applied" | "auto-matched";
export interface IJobApplication extends Document {
    jobId: mongoose.Types.ObjectId;
    userId?: mongoose.Types.ObjectId;
    profileId?: mongoose.Types.ObjectId;
    applicantName: string;
    email: string;
    phone: string;
    role: string;
    skills: string[];
    coverLetter?: string;
    resumeUrl?: string;
    status: ApplicationStatus;
    appliedDate: Date;
    applicationSource: ApplicationSource;
    matchPercentage: number;
}
declare const _default: mongoose.Model<IJobApplication, {}, {}, {}, mongoose.Document<unknown, {}, IJobApplication, {}, {}> & IJobApplication & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=JobApplication.d.ts.map