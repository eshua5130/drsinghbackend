"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = getProfile;
exports.sortExperience = sortExperience;
exports.maybeUpload = maybeUpload;
exports.isStep1ProfileValid = isStep1ProfileValid;
const JobseekerProfile_1 = __importDefault(require("../../models/JobseekerProfile"));
const r2Upload_1 = require("../../utils/r2Upload");
// ─── helpers ────────────────────────────────────────────────────────────────
async function getProfile(userId) {
    return JobseekerProfile_1.default.findOne({ user: userId });
}
function sortExperience(expList) {
    if (!Array.isArray(expList))
        return [];
    return [...expList].sort((a, b) => {
        const getEndTime = (exp) => {
            if (exp.isCurrent)
                return new Date("9999-12-31").getTime();
            const time = exp.endDate ? new Date(exp.endDate).getTime() : 0;
            return isNaN(time) ? 0 : time;
        };
        const getStartTime = (exp) => {
            const time = exp.startDate ? new Date(exp.startDate).getTime() : 0;
            return isNaN(time) ? 0 : time;
        };
        const endA = getEndTime(a);
        const endB = getEndTime(b);
        if (endA !== endB) {
            return endB - endA;
        }
        const startA = getStartTime(a);
        const startB = getStartTime(b);
        return startB - startA;
    });
}
async function maybeUpload(file, folder) {
    if (!file)
        return undefined;
    return (0, r2Upload_1.uploadToR2)(file.buffer, file.originalname, file.mimetype, folder);
}
function isStep1ProfileValid(profile) {
    return !!(profile.firstName?.trim() &&
        profile.fatherFirstName?.trim() &&
        profile.fatherLastName?.trim() &&
        profile.dateOfBirth?.trim() &&
        profile.address?.trim() &&
        profile.district?.trim() &&
        profile.state?.trim() &&
        profile.pinCode?.trim() &&
        profile.phone?.trim() &&
        profile.socialCategory?.trim() &&
        profile.isPhoneVerified);
}
//# sourceMappingURL=helpers.js.map