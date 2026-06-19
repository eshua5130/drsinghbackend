"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const eduLevelSchema = {
    schoolName: { type: String, default: "" },
    yearOfPassing: { type: String, default: "" },
    percentage: { type: String, default: "" },
    certificateUrl: { type: String },
};
const optionalEduSchema = {
    name: { type: String, default: "" },
    specialization: { type: String, default: "" },
    instituteName: { type: String, default: "" },
    yearOfCompletion: { type: String, default: "" },
    certificateUrl: { type: String },
};
const JobseekerProfileSchema = new mongoose_1.Schema({
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    firstName: { type: String },
    lastName: { type: String },
    fatherFirstName: { type: String },
    fatherLastName: { type: String },
    dateOfBirth: { type: String },
    aadhaarUrl: { type: String },
    address: { type: String },
    district: { type: String },
    state: { type: String },
    pinCode: { type: String },
    phone: { type: String },
    socialCategory: { type: String },
    phoneOtp: { type: String },
    phoneOtpExpiry: { type: Date },
    isPhoneVerified: { type: Boolean, default: false },
    utrNumber: { type: String },
    paymentReceiptUrl: { type: String },
    educationDetails: {
        highSchool: { type: eduLevelSchema, default: () => ({}) },
        intermediate: { type: eduLevelSchema, default: () => ({}) },
        diploma: { type: optionalEduSchema, default: () => ({}) },
        professionalCourse: { type: optionalEduSchema, default: () => ({}) },
        postgraduate: { type: optionalEduSchema, default: () => ({}) },
    },
    workExperience: [
        {
            company: { type: String },
            jobTitle: { type: String },
            employmentType: { type: String },
            startDate: { type: String },
            endDate: { type: String },
            isCurrent: { type: Boolean, default: false },
            description: { type: [String], default: [] },
        },
    ],
    jobCategories: { type: [String], default: [] },
    preferredLocations: { type: [String], default: [] },
    expectedSalary: { type: String },
    noticePeriod: { type: String },
    skills: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    resumeUrl: { type: String },
    photoUrl: { type: String },
    signatureUrl: { type: String },
    experienceCertificatesUrl: { type: String },
    additionalDocumentsUrl: { type: String },
    headline: { type: String },
    bio: { type: String },
    avatar: { type: String },
    location: { type: String },
    appliedJobs: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "Job" }],
    registrationStep: { type: Number, default: 1 },
    registrationCompleted: { type: Boolean, default: false },
}, { timestamps: true });
exports.default = mongoose_1.default.model("JobseekerProfile", JobseekerProfileSchema);
//# sourceMappingURL=JobseekerProfile.js.map