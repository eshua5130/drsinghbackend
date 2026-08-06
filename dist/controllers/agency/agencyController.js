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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyAgencyEmailOtp = exports.sendAgencyEmailOtp = exports.verifyAgencyMobileOtp = exports.sendAgencyMobileOtp = exports.updateAgencyApplicationStatus = exports.getAgencyJobApplications = exports.deleteAgencyJob = exports.updateAgencyJob = exports.createAgencyJob = exports.getAgencyJobById = exports.getAgencyJobs = exports.getAgencyStats = exports.getAgencyCandidates = exports.upsertAgencyProfile = exports.getAgencyProfile = void 0;
const AgencyProfile_1 = __importDefault(require("../../models/AgencyProfile"));
const Job_1 = __importStar(require("../../models/Job"));
const JobApplication_1 = __importDefault(require("../../models/JobApplication"));
const User_1 = __importDefault(require("../../models/User"));
const JobseekerProfile_1 = __importDefault(require("../../models/JobseekerProfile"));
const Notification_1 = __importDefault(require("../../models/Notification"));
const msg91_1 = require("../../services/msg91");
// GET /api/agency/profile
const getAgencyProfile = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).lean();
        const userDoc = await User_1.default.findById(req.user.id).select("name email isEmailVerified").lean();
        res.json({
            success: true,
            profile: profile ? {
                ...profile,
                email: userDoc?.email ?? profile.email ?? "",
                isEmailVerified: userDoc?.isEmailVerified ?? false,
            } : {
                user: req.user.id,
                companyName: userDoc?.name ?? "",
                email: userDoc?.email ?? "",
                isEmailVerified: userDoc?.isEmailVerified ?? false,
                isPhoneVerified: false,
            }
        });
    }
    catch (err) {
        console.error("getAgencyProfile error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch profile" });
    }
};
exports.getAgencyProfile = getAgencyProfile;
// POST /api/agency/profile  — create or update (upsert)
const upsertAgencyProfile = async (req, res) => {
    try {
        const { companyName, industry, size, foundedYear, website, email, phone, address, city, state, pincode, description, missionStatement, visionStatement, gstNumber, panNumber, isPhoneVerified, isEmailVerified, medicalOwnership, medicalFacilityType, medicalAcademicStatus } = req.body;
        if (!companyName) {
            res.status(400).json({ success: false, message: "Company name is required" });
            return;
        }
        const userDoc = await User_1.default.findById(req.user.id);
        if (!userDoc) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        let profile = await AgencyProfile_1.default.findOne({ user: req.user.id });
        // Handle email update check
        if (email && email.trim().toLowerCase() !== userDoc.email) {
            if (!isEmailVerified && !userDoc.isEmailVerified) {
                res.status(400).json({ success: false, message: "Please verify your new email first" });
                return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                res.status(400).json({ success: false, message: "Invalid email format" });
                return;
            }
            const taken = await User_1.default.findOne({ email: email.trim().toLowerCase(), _id: { $ne: req.user.id } });
            if (taken) {
                res.status(409).json({ success: false, message: "Email already in use" });
                return;
            }
            userDoc.email = email.trim().toLowerCase();
            userDoc.isEmailVerified = true;
            await userDoc.save();
        }
        // Handle phone update check
        if (phone && phone.trim() !== (profile?.phone || "")) {
            if (!isPhoneVerified && !profile?.isPhoneVerified) {
                res.status(400).json({ success: false, message: "Please verify your new mobile number first" });
                return;
            }
            const phoneRegex = /^\d{10}$/;
            if (!phoneRegex.test(phone)) {
                res.status(400).json({ success: false, message: "Phone number must be exactly 10 digits" });
                return;
            }
            const taken = await User_1.default.findOne({ phone: phone.trim(), _id: { $ne: req.user.id } });
            if (taken) {
                res.status(409).json({ success: false, message: "Mobile number is already registered by another account" });
                return;
            }
            userDoc.phone = phone.trim();
            await userDoc.save();
        }
        if (!profile) {
            profile = new AgencyProfile_1.default({
                user: req.user.id,
                companyName,
                industry,
                size,
                foundedYear,
                website,
                email,
                phone,
                address,
                city,
                state,
                pincode,
                description,
                missionStatement,
                visionStatement,
                gstNumber,
                panNumber,
                isPhoneVerified: !!isPhoneVerified,
                medicalOwnership,
                medicalFacilityType,
                medicalAcademicStatus,
            });
        }
        else {
            Object.assign(profile, {
                companyName, industry, size, foundedYear, website, email, phone,
                address, city, state, pincode, description, missionStatement,
                visionStatement, gstNumber, panNumber,
                medicalOwnership, medicalFacilityType, medicalAcademicStatus,
                ...(isPhoneVerified !== undefined && { isPhoneVerified: !!isPhoneVerified }),
            });
        }
        await profile.save();
        res.json({
            success: true,
            message: "Profile saved successfully",
            profile: {
                ...profile.toObject(),
                email: userDoc.email,
                isEmailVerified: userDoc.isEmailVerified,
            }
        });
    }
    catch (err) {
        console.error("upsertAgencyProfile error:", err);
        res.status(500).json({ success: false, message: "Failed to save profile" });
    }
};
exports.upsertAgencyProfile = upsertAgencyProfile;
// GET /api/agency/candidates  (Fetch real jobseekers from database with profile & pagination)
const getAgencyCandidates = async (req, res) => {
    try {
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        if (!directJobpost) {
            res.status(403).json({ success: false, message: "Direct talent access is disabled", directJobpost: false });
            return;
        }
        const { search, category, page = "1", limit = "12" } = req.query;
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;
        let matchingUserIds = null;
        if (search || category) {
            const profileFilter = {};
            const profileOrConditions = [];
            if (search) {
                profileOrConditions.push({ skills: { $regex: search, $options: "i" } }, { jobCategories: { $regex: search, $options: "i" } }, { headline: { $regex: search, $options: "i" } }, { firstName: { $regex: search, $options: "i" } }, { lastName: { $regex: search, $options: "i" } }, { district: { $regex: search, $options: "i" } }, { state: { $regex: search, $options: "i" } }, { "educationDetails.professionalCourse.name": { $regex: search, $options: "i" } }, { "educationDetails.diploma.name": { $regex: search, $options: "i" } });
            }
            if (category && category !== "All") {
                profileFilter.jobCategories = { $regex: category, $options: "i" };
            }
            if (profileOrConditions.length > 0) {
                profileFilter.$or = profileOrConditions;
            }
            // Find profiles matching skill/category/headline/name
            const matchedProfiles = await JobseekerProfile_1.default.find(profileFilter).select("user").lean();
            const profileUserIds = matchedProfiles.map((p) => p.user);
            // Also search User model for name/email/phone match if search string provided
            let directUserIds = [];
            if (search) {
                const directUsers = await User_1.default.find({
                    userType: "jobseeker",
                    status: "active",
                    $or: [
                        { name: { $regex: search, $options: "i" } },
                        { email: { $regex: search, $options: "i" } },
                        { phone: { $regex: search, $options: "i" } },
                    ],
                }).select("_id").lean();
                directUserIds = directUsers.map((u) => u._id);
            }
            // Combine user IDs from profile search and user model search
            matchingUserIds = Array.from(new Set([...profileUserIds.map(String), ...directUserIds.map(String)]));
        }
        const userFilter = { userType: "jobseeker", status: "active" };
        if (matchingUserIds !== null) {
            userFilter._id = { $in: matchingUserIds };
        }
        const [jobseekers, totalUsers] = await Promise.all([
            User_1.default.find(userFilter).select("name email phone status createdAt").sort("-createdAt").skip(skip).limit(limitNum).lean(),
            User_1.default.countDocuments(userFilter),
        ]);
        const userIds = jobseekers.map(u => u._id);
        const profiles = await JobseekerProfile_1.default.find({ user: { $in: userIds } }).lean();
        const profileMap = new Map();
        profiles.forEach(p => profileMap.set(p.user.toString(), p));
        const candidates = jobseekers.map(u => {
            const p = profileMap.get(u._id.toString());
            return {
                id: u._id.toString(),
                name: p?.firstName ? `${p.firstName} ${p.lastName ?? ""}`.trim() : u.name,
                userType: "jobseeker",
                role: p?.headline || p?.educationDetails?.professionalCourse?.name || "Job Seeker",
                category: p?.jobCategories?.[0] || "General",
                experience: p?.workExperience?.length ? `${p.workExperience.length} Year(s)` : "Fresher",
                location: p?.district ? `${p.district}, ${p.state ?? ""}` : (p?.address || "India"),
                skills: p?.skills?.length ? p.skills : ["Verified Applicant"],
                verifiedBadge: "SDTech Verified Applicant",
                education: p?.educationDetails?.professionalCourse?.name || p?.educationDetails?.intermediate?.schoolName || "Graduation",
                availability: p?.noticePeriod || "Immediate Joiner",
                email: u.email,
                phone: p?.phone || u.phone || "Not provided",
                resumeUrl: p?.resumeUrl || "#",
                certificates: p?.experienceCertificatesUrl ? [{ title: "Experience Certificate", issuer: "Previous Employer", date: "Verified", link: p.experienceCertificatesUrl }] : [],
                languages: p?.languages || ["English", "Hindi"],
                expectedSalary: p?.expectedSalary || "Negotiable"
            };
        });
        res.status(200).json({
            success: true,
            candidates,
            total: totalUsers,
            page: pageNum,
            pages: Math.ceil(totalUsers / limitNum),
            directJobpost: true,
        });
    }
    catch (error) {
        console.error("getAgencyCandidates error:", error);
        res.status(500).json({ success: false, message: error.message || "Failed to fetch candidates" });
    }
};
exports.getAgencyCandidates = getAgencyCandidates;
// GET /api/agency/stats
const getAgencyStats = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.json({ success: true, stats: { activeJobs: 0, totalApplications: 0, totalViews: 0, avgApplications: 0 } });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const orgId = profile._id;
        const [activeJobs, allJobs] = await Promise.all([
            Job_1.default.countDocuments({ organization: orgId, status: "Active" }),
            Job_1.default.find({ organization: orgId }).select("applications views").lean(),
        ]);
        const totalApplications = directJobpost ? allJobs.reduce((s, j) => s + (j.applications ?? 0), 0) : 0;
        const totalViews = directJobpost ? allJobs.reduce((s, j) => s + (j.views ?? 0), 0) : 0;
        const avgApplications = directJobpost && allJobs.length > 0 ? Math.round(totalApplications / allJobs.length) : 0;
        res.json({ success: true, stats: { activeJobs, totalApplications, totalViews, avgApplications }, directJobpost });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch stats" });
    }
};
exports.getAgencyStats = getAgencyStats;
// GET /api/agency/jobs
const getAgencyJobs = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.json({ success: true, jobs: [], total: 0 });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const { search, status, department, page = "1", limit = "10", sort = "-createdAt", } = req.query;
        const filter = { organization: profile._id };
        if (status)
            filter.status = status;
        if (department)
            filter.department = department;
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { department: { $regex: search, $options: "i" } },
            ];
        }
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;
        const [jobs, total] = await Promise.all([
            Job_1.default.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
            Job_1.default.countDocuments(filter),
        ]);
        const mappedJobs = jobs.map((j) => {
            const mapped = { ...j, _id: j._id.toString() };
            if (!directJobpost) {
                mapped.applications = 0;
                mapped.views = 0;
            }
            return mapped;
        });
        res.json({
            success: true,
            jobs: mappedJobs,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            directJobpost,
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch jobs" });
    }
};
exports.getAgencyJobs = getAgencyJobs;
// GET /api/agency/jobs/:id
const getAgencyJobById = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.status(403).json({ success: false, message: "Profile not found" });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const job = await Job_1.default.findOne({ _id: req.params.id, organization: profile._id }).lean();
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        const responseJob = { ...job, _id: job._id.toString() };
        if (!directJobpost) {
            responseJob.applications = 0;
            responseJob.views = 0;
        }
        res.json({
            success: true,
            job: responseJob,
            directJobpost,
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch job details" });
    }
};
exports.getAgencyJobById = getAgencyJobById;
// POST /api/agency/jobs
const createAgencyJob = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).lean();
        if (!profile) {
            res.status(403).json({ success: false, message: "Complete your company profile before posting a job" });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const { title, location, salary, jobType, category, department, description, requirements, responsibilities, niceToHave, skills, benefits, workMode, employmentLevel, minExperience, maxExperience, education, status, country, placementLocation, medicalOwnership, medicalFacilityType, medicalAcademicStatus } = req.body;
        if (!title || !location || !jobType || !category || !description || !requirements || !country || !placementLocation) {
            res.status(400).json({ success: false, message: "Required fields missing" });
            return;
        }
        let finalStatus = status || "Active";
        if (!directJobpost && finalStatus === "Active") {
            finalStatus = "Pending";
        }
        const minExp = minExperience !== undefined ? Number(minExperience) : 0;
        const maxExp = maxExperience !== undefined ? Number(maxExperience) : 0;
        const computedExperience = (0, Job_1.formatExperience)(minExp, maxExp);
        const job = await Job_1.default.create({
            title,
            company: profile.companyName,
            location,
            country,
            placementLocation,
            salary: salary || "",
            jobType,
            category,
            department,
            description,
            requirements,
            responsibilities,
            niceToHave,
            skills: skills ? (Array.isArray(skills) ? skills : skills.split(",").map((s) => s.trim()).filter(Boolean)) : [],
            benefits,
            workMode,
            employmentLevel,
            minExperience: minExp,
            maxExperience: maxExp,
            experience: computedExperience,
            education,
            status: finalStatus,
            postedBy: req.user.id,
            organization: profile._id,
            isDirectPost: directJobpost, // flag so jobseekers can see company info
            medicalOwnership: medicalOwnership || undefined,
            medicalFacilityType: medicalFacilityType || undefined,
            medicalAcademicStatus: medicalAcademicStatus || undefined,
        });
        res.status(201).json({
            success: true,
            message: "Job posted successfully",
            job: { ...job.toObject(), _id: job._id.toString() },
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to create job" });
    }
};
exports.createAgencyJob = createAgencyJob;
// PUT /api/agency/jobs/:id
const updateAgencyJob = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.status(403).json({ success: false, message: "Profile not found" });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const updates = { ...req.body };
        if (updates.status === "Active" && !directJobpost) {
            updates.status = "Pending";
        }
        if (updates.minExperience !== undefined || updates.maxExperience !== undefined) {
            const minExp = Number(updates.minExperience) || 0;
            const maxExp = Number(updates.maxExperience) || 0;
            updates.experience = (0, Job_1.formatExperience)(minExp, maxExp);
        }
        const job = await Job_1.default.findOneAndUpdate({ _id: req.params.id, organization: profile._id }, updates, { new: true, runValidators: true }).lean();
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        res.json({ success: true, message: "Job updated successfully", job: { ...job, _id: job._id.toString() } });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to update job" });
    }
};
exports.updateAgencyJob = updateAgencyJob;
// DELETE /api/agency/jobs/:id
const deleteAgencyJob = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.status(403).json({ success: false, message: "Profile not found" });
            return;
        }
        const job = await Job_1.default.findOneAndDelete({ _id: req.params.id, organization: profile._id });
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        await JobApplication_1.default.deleteMany({ jobId: req.params.id });
        res.json({ success: true, message: "Job deleted successfully" });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to delete job" });
    }
};
exports.deleteAgencyJob = deleteAgencyJob;
// GET /api/agency/jobs/:id/applications
const getAgencyJobApplications = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id }).select("_id").lean();
        if (!profile) {
            res.status(403).json({ success: false, message: "Profile not found" });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id).select("directJobpost").lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const job = await Job_1.default.findOne({ _id: req.params.id, organization: profile._id }).lean();
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        if (!directJobpost) {
            res.json({
                success: true,
                job: { ...job, _id: job._id.toString(), applications: 0, views: 0 },
                applications: [],
                total: 0,
                directJobpost,
            });
            return;
        }
        const appFilter = { jobId: req.params.id, applicationSource: { $ne: "auto-matched" } };
        const matchedFilter = { jobId: req.params.id, applicationSource: "auto-matched" };
        const { search, status } = req.query;
        if (status) {
            appFilter.status = status;
            matchedFilter.status = status;
        }
        if (search) {
            const searchObj = {
                $or: [
                    { applicantName: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                ]
            };
            appFilter.$or = searchObj.$or;
            matchedFilter.$or = searchObj.$or;
        }
        const [applications, matchedCandidates] = await Promise.all([
            JobApplication_1.default.find(appFilter).sort("-appliedDate").lean(),
            JobApplication_1.default.find(matchedFilter).sort("-matchPercentage").lean(),
        ]);
        res.json({
            success: true,
            job: { ...job, _id: job._id.toString() },
            applications: applications.map((a) => ({ ...a, _id: a._id.toString(), jobId: a.jobId.toString() })),
            matchedCandidates: matchedCandidates.map((m) => ({ ...m, _id: m._id.toString(), jobId: m.jobId.toString() })),
            total: applications.length,
            directJobpost,
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch applications" });
    }
};
exports.getAgencyJobApplications = getAgencyJobApplications;
// PATCH /api/agency/jobs/:id/applications/:appId/status
const updateAgencyApplicationStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!["New", "Shortlisted", "Rejected"].includes(status)) {
            res.status(400).json({ success: false, message: "Invalid status" });
            return;
        }
        const application = await JobApplication_1.default.findByIdAndUpdate(req.params.appId, { status }, { new: true }).lean();
        if (!application) {
            res.status(404).json({ success: false, message: "Application not found" });
            return;
        }
        // Trigger notification for the jobseeker
        if (application.userId) {
            try {
                const type = status === "Rejected" ? "received" : "update";
                const title = status === "Rejected" ? "Application Update" : "Application Shortlisted";
                const description = status === "Rejected"
                    ? `Your application for ${application.role} was rejected.`
                    : `Congratulations! Your application for ${application.role} has been shortlisted.`;
                await Notification_1.default.create({
                    recipient: application.userId,
                    type,
                    title,
                    description,
                });
            }
            catch (err) {
                console.error("Failed to create agency status update notification:", err);
            }
        }
        res.json({ success: true, message: "Application status updated", application: { ...application, _id: application._id.toString() } });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to update application status" });
    }
};
exports.updateAgencyApplicationStatus = updateAgencyApplicationStatus;
// POST /api/agency/profile/send-otp
const sendAgencyMobileOtp = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id });
        if (!profile) {
            res.status(404).json({ success: false, message: "Agency profile not found. Please save profile details first." });
            return;
        }
        const { mobile } = req.body;
        if (!mobile || mobile.trim().length !== 10) {
            res.status(400).json({ success: false, message: "Valid 10-digit mobile number is required" });
            return;
        }
        // Check if phone number is already registered by another user
        const existingUser = await User_1.default.findOne({ phone: mobile, _id: { $ne: req.user.id } });
        if (existingUser) {
            res.status(409).json({ success: false, message: "Mobile number is already registered" });
            return;
        }
        const localOtp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        try {
            await (0, msg91_1.sendOtpViaMSG91)(mobile, localOtp);
        }
        catch (err) {
            console.warn(`[SMS OTP MSG91] Failed to send OTP via MSG91 for ${mobile}: ${err.message}.`);
        }
        console.log(`[SMS OTP] Mobile OTP for agency ${req.user.id} (${mobile}): ${localOtp}`);
        profile.phone = mobile;
        profile.phoneOtp = localOtp;
        profile.phoneOtpExpiry = expiry;
        profile.isPhoneVerified = false;
        await profile.save();
        res.json({ success: true, message: "OTP sent successfully" });
    }
    catch (err) {
        console.error("sendAgencyMobileOtp error:", err);
        res.status(500).json({ success: false, message: err.message || "Server error" });
    }
};
exports.sendAgencyMobileOtp = sendAgencyMobileOtp;
// POST /api/agency/profile/verify-otp
const verifyAgencyMobileOtp = async (req, res) => {
    try {
        const profile = await AgencyProfile_1.default.findOne({ user: req.user.id });
        if (!profile) {
            res.status(404).json({ success: false, message: "Agency profile not found" });
            return;
        }
        const { otp } = req.body;
        if (!otp) {
            res.status(400).json({ success: false, message: "OTP is required" });
            return;
        }
        if (!profile.phone) {
            res.status(400).json({ success: false, message: "No mobile number on file. Please send OTP first." });
            return;
        }
        if (!profile.phoneOtp || !profile.phoneOtpExpiry) {
            res.status(400).json({ success: false, message: "No OTP sent for this number" });
            return;
        }
        if (profile.phoneOtpExpiry < new Date()) {
            res.status(400).json({ success: false, message: "OTP has expired" });
            return;
        }
        if (profile.phoneOtp !== otp) {
            res.status(400).json({ success: false, message: "Invalid OTP" });
            return;
        }
        profile.isPhoneVerified = true;
        profile.phoneOtp = undefined;
        profile.phoneOtpExpiry = undefined;
        await profile.save();
        // Sync the verified phone number to the User document
        try {
            await User_1.default.findByIdAndUpdate(req.user.id, { phone: profile.phone });
        }
        catch (err) {
            console.error("Failed to sync verified phone number to User:", err);
        }
        res.json({ success: true, message: "Mobile number verified successfully", profile });
    }
    catch (err) {
        console.error("verifyAgencyMobileOtp error:", err);
        res.status(400).json({ success: false, message: err.message || "OTP verification failed" });
    }
};
exports.verifyAgencyMobileOtp = verifyAgencyMobileOtp;
// POST /api/agency/profile/send-email-otp
const sendAgencyEmailOtp = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            res.status(400).json({ success: false, message: "Email is required" });
            return;
        }
        // Check if email is already registered by another user
        const existingUser = await User_1.default.findOne({ email: email.toLowerCase(), _id: { $ne: req.user.id } });
        if (existingUser) {
            res.status(409).json({ success: false, message: "Email is already in use by another account" });
            return;
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        // Store in User document
        await User_1.default.findByIdAndUpdate(req.user.id, {
            emailOtp: otp,
            emailOtpExpiry: expiry
        });
        try {
            await (0, msg91_1.sendEmailOtpViaMSG91)(email, otp);
        }
        catch (err) {
            console.warn(`[EMAIL OTP MSG91 FALLBACK] Failed to send email via MSG91 for ${email}: ${err.message}. Falling back to console OTP.`);
        }
        // Print to console fallback (always logged so devs/testers can see it regardless of MSG91 state)
        console.log(`[EMAIL OTP] Email OTP for agency user ${req.user.id} (${email}): ${otp}`);
        res.json({ success: true, message: "OTP sent successfully" });
    }
    catch (err) {
        console.error("sendAgencyEmailOtp error:", err);
        res.status(500).json({ success: false, message: err.message || "Server error" });
    }
};
exports.sendAgencyEmailOtp = sendAgencyEmailOtp;
// POST /api/agency/profile/verify-email-otp
const verifyAgencyEmailOtp = async (req, res) => {
    try {
        const { otp, email } = req.body;
        if (!otp) {
            res.status(400).json({ success: false, message: "OTP is required" });
            return;
        }
        // Retrieve User document including select: false fields
        const user = await User_1.default.findById(req.user.id).select("+emailOtp +emailOtpExpiry");
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        if (!user.emailOtp || !user.emailOtpExpiry) {
            res.status(400).json({ success: false, message: "No OTP sent for this email address" });
            return;
        }
        if (user.emailOtpExpiry < new Date()) {
            res.status(400).json({ success: false, message: "OTP has expired" });
            return;
        }
        if (user.emailOtp !== otp) {
            res.status(400).json({ success: false, message: "Invalid OTP" });
            return;
        }
        // Verification succeeded
        user.isEmailVerified = true;
        user.emailOtp = undefined;
        user.emailOtpExpiry = undefined;
        if (email && email.toLowerCase() !== user.email) {
            user.email = email.toLowerCase();
        }
        await user.save();
        res.json({ success: true, message: "Email verified successfully" });
    }
    catch (err) {
        console.error("verifyAgencyEmailOtp error:", err);
        res.status(400).json({ success: false, message: err.message || "OTP verification failed" });
    }
};
exports.verifyAgencyEmailOtp = verifyAgencyEmailOtp;
//# sourceMappingURL=agencyController.js.map