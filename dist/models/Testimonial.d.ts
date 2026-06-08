import mongoose, { Document } from "mongoose";
export interface ITestimonial extends Document {
    name: string;
    role: string;
    company: string;
    content: string;
    rating: number;
    image?: string;
    section: "home" | "job-placement" | "employer" | "skill-development";
    order: number;
    status: "Active" | "Inactive";
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ITestimonial, {}, {}, {}, mongoose.Document<unknown, {}, ITestimonial, {}, {}> & ITestimonial & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Testimonial.d.ts.map