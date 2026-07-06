import mongoose, { Document } from "mongoose";
export interface IAgencyProfile extends Document {
    user: mongoose.Types.ObjectId;
    companyName: string;
    industry?: string;
    size?: string;
    foundedYear?: string;
    website?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    description?: string;
    missionStatement?: string;
    visionStatement?: string;
    logo?: string;
    gstNumber?: string;
    panNumber?: string;
    isPhoneVerified?: boolean;
    phoneOtp?: string;
    phoneOtpExpiry?: Date;
    isVerified: boolean;
    medicalOwnership?: string;
    medicalFacilityType?: string;
    medicalAcademicStatus?: string;
}
declare const _default: mongoose.Model<IAgencyProfile, {}, {}, {}, mongoose.Document<unknown, {}, IAgencyProfile, {}, {}> & IAgencyProfile & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=AgencyProfile.d.ts.map