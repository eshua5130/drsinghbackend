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
const internshipApplicationSchema = new mongoose_1.Schema({
    internshipId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Internship", required: true, index: true },
    studentId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    applicantName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    university: { type: String, required: true, trim: true },
    graduationYear: { type: String, required: true, trim: true },
    resumeUrl: { type: String, required: true },
    coverLetter: { type: String, default: "" },
    status: {
        type: String,
        enum: ["Applied", "Pending Payment", "Registered", "Shortlisted", "Rejected", "Completed"],
        default: "Applied",
    },
    originalFee: { type: Number, required: true, min: 0 },
    finalFee: { type: Number, required: true, min: 0 },
    waiverRequest: {
        requested: { type: Boolean, default: false },
        reason: { type: String, default: "" },
        status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
        requestedAt: { type: Date },
        reviewedAt: { type: Date },
        reducedFee: { type: Number, default: 0, min: 0 },
        adminComments: { type: String, default: "" },
    },
    paymentId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Payment", default: null },
}, { timestamps: true });
internshipApplicationSchema.index({ internshipId: 1, studentId: 1 }, { unique: true });
exports.default = mongoose_1.default.model("InternshipApplication", internshipApplicationSchema);
//# sourceMappingURL=InternshipApplication.js.map