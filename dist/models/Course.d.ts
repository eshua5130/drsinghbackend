import mongoose, { Document } from "mongoose";
export type CourseType = "Course" | "Workshop";
export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";
export type CourseStatus = "Active" | "Closed" | "Draft";
export interface ICourse extends Document {
    title: string;
    description: string;
    provider: string;
    instructor: string;
    type: CourseType;
    level: CourseLevel;
    duration: string;
    maxStudents: number;
    status: CourseStatus;
    thumbnail?: string;
    enrolled: number;
    rating: number;
    certificate: boolean;
    price: number;
    originalPrice: number;
    discount: number;
    whatYoullLearn: string[];
    requirements: string[];
    skills: string[];
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICourse, {}, {}, {}, mongoose.Document<unknown, {}, ICourse, {}, {}> & ICourse & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Course.d.ts.map