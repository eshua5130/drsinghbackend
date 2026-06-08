import mongoose, { Document } from "mongoose";
export interface IStudentProfile extends Document {
    user: mongoose.Types.ObjectId;
    phone?: string;
    college?: string;
    course?: string;
    year?: string;
    skills: string[];
    bio?: string;
    avatar?: string;
    enrolledCourses: mongoose.Types.ObjectId[];
    enrolledWorkshops: mongoose.Types.ObjectId[];
}
declare const _default: mongoose.Model<IStudentProfile, {}, {}, {}, mongoose.Document<unknown, {}, IStudentProfile, {}, {}> & IStudentProfile & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=StudentProfile.d.ts.map