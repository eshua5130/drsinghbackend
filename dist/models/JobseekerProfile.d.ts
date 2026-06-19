import mongoose, { Document } from "mongoose";
interface EduLevel {
    schoolName: string;
    yearOfPassing: string;
    percentage: string;
    certificateUrl?: string;
}
interface OptionalEdu {
    name: string;
    specialization?: string;
    instituteName: string;
    yearOfCompletion: string;
    certificateUrl?: string;
}
interface WorkExperience {
    company: string;
    jobTitle: string;
    employmentType: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description: string[];
}
export interface IJobseekerProfile extends Document {
    user: mongoose.Types.ObjectId;
    firstName?: string;
    lastName?: string;
    fatherFirstName?: string;
    fatherLastName?: string;
    dateOfBirth?: string;
    aadhaarUrl?: string;
    address?: string;
    district?: string;
    state?: string;
    pinCode?: string;
    phone?: string;
    socialCategory?: string;
    phoneOtp?: string;
    phoneOtpExpiry?: Date;
    isPhoneVerified?: boolean;
    utrNumber?: string;
    paymentReceiptUrl?: string;
    educationDetails?: {
        highSchool: EduLevel;
        intermediate: EduLevel;
        diploma: OptionalEdu;
        professionalCourse: OptionalEdu;
        postgraduate: OptionalEdu;
    };
    workExperience: WorkExperience[];
    jobCategories: string[];
    preferredLocations: string[];
    expectedSalary?: string;
    noticePeriod?: string;
    skills: string[];
    languages: string[];
    resumeUrl?: string;
    photoUrl?: string;
    signatureUrl?: string;
    experienceCertificatesUrl?: string;
    additionalDocumentsUrl?: string;
    headline?: string;
    bio?: string;
    avatar?: string;
    location?: string;
    appliedJobs: mongoose.Types.ObjectId[];
    registrationStep: number;
    registrationCompleted: boolean;
}
declare const _default: mongoose.Model<IJobseekerProfile, {}, {}, {}, mongoose.Document<unknown, {}, IJobseekerProfile, {}, {}> & IJobseekerProfile & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=JobseekerProfile.d.ts.map