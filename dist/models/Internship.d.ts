import mongoose, { Document } from "mongoose";
export type InternshipStatus = "Pending" | "Active" | "Closed" | "Draft";
export interface IInternship extends Document {
    title: string;
    company: string;
    location: string;
    category: string;
    description: string;
    stipend: string;
    duration: string;
    skills: string[];
    requirements: string[];
    perks?: string[];
    fee: number;
    status: InternshipStatus;
    postedBy?: mongoose.Types.ObjectId;
    organization?: mongoose.Types.ObjectId;
    isDirectPost: boolean;
    country?: string;
    placementLocation?: string;
    medicalOwnership?: string;
    medicalFacilityType?: string;
    medicalAcademicStatus?: string;
    startDate?: Date;
    endDate?: Date;
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IInternship, {}, {}, {}, mongoose.Document<unknown, {}, IInternship, {}, {}> & IInternship & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Internship.d.ts.map