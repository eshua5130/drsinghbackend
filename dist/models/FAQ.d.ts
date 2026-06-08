import mongoose, { Document } from "mongoose";
export interface IFAQ extends Document {
    question: string;
    answer: string;
    section: "home" | "job-placement" | "employer" | "skill-development";
    order: number;
    status: "Active" | "Inactive";
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IFAQ, {}, {}, {}, mongoose.Document<unknown, {}, IFAQ, {}, {}> & IFAQ & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=FAQ.d.ts.map