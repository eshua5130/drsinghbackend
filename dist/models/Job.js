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
exports.formatExperience = formatExperience;
const mongoose_1 = __importStar(require("mongoose"));
const jobSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    salary: { type: String, default: "" },
    jobType: {
        type: String,
        enum: ["Full-time", "Part-time", "Contract", "Internship", "Freelance", "Remote"],
        required: true,
    },
    category: { type: String, required: true, trim: true },
    department: { type: String, trim: true },
    placementLocation: {
        type: String,
        enum: ["Institution", "Site", "Workingplace", "Clinic", "Home", "Medical"],
        required: true
    },
    country: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    requirements: [{ type: String, required: true }],
    responsibilities: [{ type: String }],
    niceToHave: [{ type: String }],
    skills: [{ type: String }],
    benefits: [{ type: String }],
    workMode: { type: String, enum: ["On-site", "Remote", "Hybrid"] },
    employmentLevel: { type: String },
    minExperience: { type: Number, default: 0 },
    maxExperience: { type: Number, default: 0 },
    experience: { type: String },
    education: { type: String },
    medicalOwnership: { type: String },
    medicalFacilityType: { type: String },
    medicalAcademicStatus: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    status: {
        type: String,
        enum: ["Active", "Closed", "Draft", "Pending"],
        default: "Draft",
    },
    applications: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    postedBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    organization: { type: mongoose_1.Schema.Types.ObjectId, ref: "AgencyProfile" },
    isDirectPost: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
}, { timestamps: true });
function formatExperience(min, max) {
    if (min === 0 && max === 0)
        return "Fresher";
    if (min === max)
        return `${min} ${min === 1 ? "Year" : "Years"}`;
    return `${min}-${max} Years`;
}
jobSchema.pre("save", function (next) {
    if (this.minExperience !== undefined && this.maxExperience !== undefined) {
        this.experience = formatExperience(this.minExperience, this.maxExperience);
    }
    next();
});
exports.default = mongoose_1.default.model("Job", jobSchema);
//# sourceMappingURL=Job.js.map