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
const internshipSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    category: { type: String, default: "Engineering", trim: true },
    description: { type: String, required: true },
    stipend: { type: String, required: true, default: "Unpaid" },
    duration: { type: String, required: true },
    skills: [{ type: String }],
    requirements: [{ type: String }],
    perks: [{ type: String }],
    fee: { type: Number, default: 0, min: 0 },
    status: {
        type: String,
        enum: ["Pending", "Active", "Closed", "Draft"],
        default: "Pending",
    },
    postedBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    organization: { type: mongoose_1.Schema.Types.ObjectId, ref: "AgencyProfile" },
    isDirectPost: { type: Boolean, default: false },
    country: { type: String, trim: true },
    placementLocation: { type: String, trim: true },
    medicalOwnership: { type: String, trim: true },
    medicalFacilityType: { type: String, trim: true },
    medicalAcademicStatus: { type: String, trim: true },
    startDate: { type: Date },
    endDate: { type: Date },
}, { timestamps: true });
exports.default = mongoose_1.default.model("Internship", internshipSchema);
//# sourceMappingURL=Internship.js.map