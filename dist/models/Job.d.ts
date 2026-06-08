import mongoose, { Document } from "mongoose";
export type JobStatus = "Active" | "Closed" | "Draft" | "Pending";
export type JobType = "Full-time" | "Part-time" | "Contract" | "Internship" | "Freelance" | "Remote";
export type WorkMode = "On-site" | "Remote" | "Hybrid";
export interface IJob extends Document {
    title: string;
    company: string;
    location: string;
    salary: string;
    jobType: JobType;
    category: string;
    department?: string;
    description: string;
    requirements: string[];
    responsibilities?: string[];
    niceToHave?: string[];
    skills?: string[];
    benefits?: string[];
    workMode?: WorkMode;
    employmentLevel?: string;
    experience?: string;
    education?: string;
    status: JobStatus;
    applications: number;
    views: number;
    postedBy?: mongoose.Types.ObjectId;
    organization?: mongoose.Types.ObjectId;
    isDirectPost: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IJob, {}, {}, {}, mongoose.Document<unknown, {}, IJob, {}, {}> & IJob & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Job.d.ts.map