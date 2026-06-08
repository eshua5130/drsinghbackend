import mongoose, { Document } from "mongoose";
export interface ISubsection {
    name: string;
    skills: string[];
}
export interface ICategory extends Document {
    name: string;
    skills: string[];
    subsections: ISubsection[];
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<ICategory, {}, {}, {}, mongoose.Document<unknown, {}, ICategory, {}, {}> & ICategory & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Category.d.ts.map