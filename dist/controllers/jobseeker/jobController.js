"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getJobseekerDashboard = exports.withdrawApplication = exports.getJobseekerApplications = exports.applyForJob = exports.getJobseekerJobById = exports.getRecommendedJobs = void 0;
const JobseekerProfile_1 = __importDefault(require("../../models/JobseekerProfile"));
const Job_1 = __importDefault(require("../../models/Job"));
const JobApplication_1 = __importDefault(require("../../models/JobApplication"));
const User_1 = __importDefault(require("../../models/User"));
const Notification_1 = __importDefault(require("../../models/Notification"));
const r2Upload_1 = require("../../utils/r2Upload");
const matchingEngine_1 = require("../../utils/matchingEngine");
// Strips internal agency/admin fields; conditionally shows company for directPost jobs
const AGENCY_HIDDEN = "-postedBy -organization";
function sanitiseJob(job) {
    const result = { ...job };
    delete result.postedBy;
    delete result.organization;
    if (!result.isDirectPost) {
        delete result.company; // hide employer name for non-direct-post jobs
    }
    return result;
}
// --- Inline scoring (kept from original calculateMatchScore + local helpers) ---
// We delegate to calculateMatchScore from utils/matching for the jobseeker view.
// GET /api/jobseeker/jobs/recommended
const getRecommendedJobs = async (req, res) => {
    try {
        const profile = await JobseekerProfile_1.default.findOne({ user: req.user.id }).lean();
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        // Fetch all active jobs without hiding company (we do it conditionally below)
        const jobs = await Job_1.default.find({ status: "Active" })
            .select(AGENCY_HIDDEN)
            .lean();
        const appliedSet = new Set((profile.appliedJobs ?? []).map((id) => id.toString()));
        const user = await User_1.default.findById(req.user.id).select("email name phone").lean();
        const enrichedProf = {
            ...profile,
            user: { _id: user?._id, email: user?.email, name: user?.name, phone: user?.phone || "" }
        };
        const scored = jobs.map((job) => {
            const score = (0, matchingEngine_1.scoreCandidate)(job, enrichedProf);
            return {
                ...sanitiseJob(job),
                matchScore: score.matchPercentage,
                hasApplied: appliedSet.has(job._id.toString()),
            };
        });
        scored.sort((a, b) => {
            if (a.hasApplied !== b.hasApplied) {
                return a.hasApplied ? 1 : -1;
            }
            return b.matchScore - a.matchScore;
        });
        res.json({ success: true, jobs: scored });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getRecommendedJobs = getRecommendedJobs;
// GET /api/jobseeker/jobs/:id
const getJobseekerJobById = async (req, res) => {
    try {
        const profile = await JobseekerProfile_1.default.findOne({ user: req.user.id }).lean();
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const job = await Job_1.default.findById(req.params.id)
            .populate("organization", "medicalOwnership medicalFacilityType medicalAcademicStatus")
            .lean();
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        if (job.status !== "Active") {
            res.status(404).json({ success: false, message: "Job not available" });
            return;
        }
        const user = await User_1.default.findById(req.user.id).select("email name phone").lean();
        const enrichedProf = {
            ...profile,
            user: { _id: user?._id, email: user?.email, name: user?.name, phone: user?.phone || "" }
        };
        const score = (0, matchingEngine_1.scoreCandidate)(job, enrichedProf);
        const hasApplied = (profile.appliedJobs ?? []).some((id) => id.toString() === job._id.toString());
        const match = {
            totalScore: score.matchPercentage,
            skillsScore: score.coreSkillScore + score.niceSkillScore,
            experienceScore: score.expScore,
            categoryScore: score.categoryScore,
            locationScore: score.locationScore,
            jobTypeScore: 0,
            educationScore: score.educationScore,
            levelScore: score.titleScore,
            matchedSkills: score.matchedSkills,
            missingSkills: score.missingSkills,
            experienceFit: score.experienceFit,
            candidateYears: score.candidateYears,
            requiredYears: score.requiredYears,
            locationScore_pct: score.locationScore,
        };
        const sanitized = sanitiseJob(job);
        if (job.organization) {
            const org = job.organization;
            if (org.medicalOwnership)
                sanitized.medicalOwnership = org.medicalOwnership;
            if (org.medicalFacilityType)
                sanitized.medicalFacilityType = org.medicalFacilityType;
            if (org.medicalAcademicStatus)
                sanitized.medicalAcademicStatus = org.medicalAcademicStatus;
        }
        res.json({
            success: true,
            job: sanitized,
            match,
            hasApplied,
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getJobseekerJobById = getJobseekerJobById;
// POST /api/jobseeker/jobs/:id/apply
const applyForJob = async (req, res) => {
    try {
        // 1. Load the jobseeker profile
        const profile = await JobseekerProfile_1.default.findOne({ user: req.user.id });
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        // 2. Ensure registration is complete
        if (!profile.registrationCompleted) {
            res.status(403).json({
                success: false,
                message: "Please complete your profile registration before applying.",
            });
            return;
        }
        // 3. Load the job
        const job = await Job_1.default.findById(req.params.id);
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found" });
            return;
        }
        if (job.status !== "Active") {
            res.status(400).json({ success: false, message: "This job is no longer accepting applications" });
            return;
        }
        // 4. Prevent duplicate applications
        const alreadyApplied = profile.appliedJobs.some((id) => id.toString() === job._id.toString());
        if (alreadyApplied) {
            res.status(409).json({ success: false, message: "You have already applied for this job" });
            return;
        }
        // 5. Upload the resume file to R2 (if provided)
        let resumeUrl;
        const resumeFile = req.files?.resume?.[0];
        if (resumeFile) {
            resumeUrl = await (0, r2Upload_1.uploadToR2)(resumeFile.buffer, resumeFile.originalname, resumeFile.mimetype, "jobseeker/applications/resumes");
        }
        // 6. Read cover letter from body
        const coverLetter = (req.body.coverLetter ?? "").trim();
        if (!coverLetter) {
            res.status(400).json({ success: false, message: "Cover letter is required." });
            return;
        }
        // 7. Resolve user info from profile
        const user = await User_1.default.findById(req.user.id).select("name email phone").lean();
        const applicantName = [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() ||
            user?.name ||
            "Unknown";
        // Compute the high-fidelity match score to save with the manual application
        const enrichedProf = {
            ...profile.toObject(),
            user: { _id: user?._id, email: user?.email, name: user?.name, phone: user?.phone }
        };
        const score = (0, matchingEngine_1.scoreCandidate)(job, enrichedProf);
        // 8. Create the application record
        await JobApplication_1.default.create({
            jobId: job._id,
            userId: req.user.id,
            profileId: profile._id,
            applicantName,
            email: user?.email ?? "",
            phone: profile.phone ?? "",
            role: job.title,
            skills: profile.skills ?? [],
            coverLetter,
            resumeUrl,
            status: "New",
            applicationSource: "applied",
            matchPercentage: score.matchPercentage,
        });
        // Create notification for application submission
        try {
            await Notification_1.default.create({
                recipient: req.user.id,
                type: "received",
                title: "Application Received",
                description: `${job.company || "Company"} received your application for ${job.title}`,
            });
        }
        catch (err) {
            console.error("Failed to create application received notification:", err);
        }
        // Remove any pre-existing auto-matched candidate record for this user & job
        // so the candidate is only shown under "Applied" and not "Matched Candidates"
        await JobApplication_1.default.deleteOne({
            jobId: job._id,
            userId: req.user.id,
            applicationSource: "auto-matched"
        });
        // 9. Increment job application counter
        await Job_1.default.findByIdAndUpdate(job._id, { $inc: { applications: 1 } });
        // 10. Track on the profile so we can check duplicate + show "Applied"
        profile.appliedJobs.push(job._id);
        await profile.save();
        res.status(201).json({
            success: true,
            message: "Application submitted successfully!",
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.applyForJob = applyForJob;
// GET /api/jobseeker/applications
const getJobseekerApplications = async (req, res) => {
    try {
        const applications = await JobApplication_1.default.find({
            userId: req.user.id,
            applicationSource: "applied",
        })
            .populate("jobId", "title company location description isDirectPost status jobType salary")
            .sort({ appliedDate: -1 });
        const sanitizedApplications = applications.map((app) => {
            const appObj = app.toObject();
            if (appObj.jobId) {
                const job = appObj.jobId;
                if (!job.isDirectPost) {
                    delete job.company;
                }
                delete job.postedBy;
                delete job.organization;
            }
            return appObj;
        });
        res.json({ success: true, applications: sanitizedApplications });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getJobseekerApplications = getJobseekerApplications;
// DELETE /api/jobseeker/applications/:id  — withdraw application
const withdrawApplication = async (req, res) => {
    try {
        const app = await JobApplication_1.default.findOne({
            _id: req.params.id,
            userId: req.user.id,
            applicationSource: "applied",
        });
        if (!app) {
            res.status(404).json({ success: false, message: "Application not found" });
            return;
        }
        // 1. Decrement job's application count
        await Job_1.default.findByIdAndUpdate(app.jobId, { $inc: { applications: -1 } });
        // 2. Remove job from JobseekerProfile's appliedJobs list
        await JobseekerProfile_1.default.findOneAndUpdate({ user: req.user.id }, { $pull: { appliedJobs: app.jobId } });
        // 3. Delete the application document
        await JobApplication_1.default.deleteOne({ _id: app._id });
        res.json({ success: true, message: "Application withdrawn successfully" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.withdrawApplication = withdrawApplication;
// GET /api/jobseeker/dashboard
const getJobseekerDashboard = async (req, res) => {
    try {
        const userId = req.user.id;
        // 1. Get statistics
        const totalApplications = await JobApplication_1.default.countDocuments({
            userId,
            applicationSource: "applied",
        });
        const inReviewCount = await JobApplication_1.default.countDocuments({
            userId,
            applicationSource: "applied",
            status: "New",
        });
        const shortlistedCount = await JobApplication_1.default.countDocuments({
            userId,
            applicationSource: "applied",
            status: "Shortlisted",
        });
        const rejectedCount = await JobApplication_1.default.countDocuments({
            userId,
            applicationSource: "applied",
            status: "Rejected",
        });
        // 2. Get recent applications (top 3)
        const recentApplications = await JobApplication_1.default.find({
            userId,
            applicationSource: "applied",
        })
            .populate("jobId", "title company location description isDirectPost status jobType salary")
            .sort({ appliedDate: -1 })
            .limit(3);
        const sanitizedRecentApplications = recentApplications.map((app) => {
            const appObj = app.toObject();
            if (appObj.jobId) {
                const job = appObj.jobId;
                if (!job.isDirectPost) {
                    delete job.company;
                }
                delete job.postedBy;
                delete job.organization;
            }
            return appObj;
        });
        // 3. Get profile completion percentage
        const profile = await JobseekerProfile_1.default.findOne({ user: userId });
        let profileCompletion = 0;
        if (profile) {
            const sections = [
                profile.phone,
                profile.firstName,
                profile.educationDetails?.highSchool?.schoolName,
                profile.workExperience && profile.workExperience.length > 0,
                profile.skills && profile.skills.length > 0,
                profile.resumeUrl,
            ];
            const filledSections = sections.filter(Boolean).length;
            profileCompletion = Math.round((filledSections / sections.length) * 100);
        }
        res.json({
            success: true,
            stats: {
                totalApplications,
                inReview: inReviewCount,
                shortlisted: shortlistedCount,
                rejected: rejectedCount,
            },
            recentApplications: sanitizedRecentApplications,
            profileCompletion,
        });
    }
    catch (err) {
        console.error("getJobseekerDashboard error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getJobseekerDashboard = getJobseekerDashboard;
//# sourceMappingURL=jobController.js.map