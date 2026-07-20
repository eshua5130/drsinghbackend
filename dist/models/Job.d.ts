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
    placementLocation: string;
    country: string;
    description: string;
    requirements: string[];
    responsibilities?: string[];
    niceToHave?: string[];
    skills?: string[];
    benefits?: string[];
    workMode?: WorkMode;
    employmentLevel?: string;
    minExperience?: number;
    maxExperience?: number;
    experience?: string;
    education?: string;
    medicalOwnership?: string;
    medicalFacilityType?: string;
    medicalAcademicStatus?: string;
    startDate?: Date;
    endDate?: Date;
    status: JobStatus;
    applications: number;
    views: number;
    postedBy?: mongoose.Types.ObjectId;
    organization?: mongoose.Types.ObjectId;
    isDirectPost: boolean;
    isFeatured: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare function formatExperience(min: number, max: number): string;
declare const _default: mongoose.Model<IJob, {}, {}, {}, mongoose.Document<unknown, {}, IJob, {}, {}> & IJob & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Job.d.ts.map