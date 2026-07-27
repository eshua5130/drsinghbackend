"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAdminApplicationStatus = exports.getAdminInternshipApplications = exports.deleteInternship = exports.updateInternship = exports.checkoutInternship = exports.requestWaiver = exports.applyInternship = exports.getStudentAppliedInternships = exports.getStudentInternshipById = exports.getStudentInternships = exports.decideWaiverRequest = exports.getAdminWaiverRequests = exports.approveInternship = exports.getAdminInternships = exports.updateAgencyApplicationStatus = exports.getAgencyInternshipApplications = exports.getAgencyInternships = exports.createAgencyInternship = void 0;
const Internship_1 = __importDefault(require("../models/Internship"));
const InternshipApplication_1 = __importDefault(require("../models/InternshipApplication"));
const Payment_1 = __importDefault(require("../models/Payment"));
const AgencyProfile_1 = __importDefault(require("../models/AgencyProfile"));
const Job_1 = __importDefault(require("../models/Job"));
const User_1 = __importDefault(require("../models/User"));
const JobseekerProfile_1 = __importDefault(require("../models/JobseekerProfile"));
const helpers_1 = require("./jobseeker/helpers");
// ─── Agency Operations ────────────────────────────────────────────────────────
const createAgencyInternship = async (req, res) => {
    try {
        const { title, location, category, description, stipend, duration, skills, requirements, perks, country, placementLocation, medicalOwnership, medicalFacilityType, medicalAcademicStatus, startDate, endDate, } = req.body;
        const agencyProfile = await AgencyProfile_1.default.findOne({ user: req.user.id });
        if (!agencyProfile) {
            res
                .status(404)
                .json({ success: false, message: "Agency profile not found" });
            return;
        }
        const dbUser = await User_1.default.findById(req.user.id)
            .select("directJobpost")
            .lean();
        const directJobpost = dbUser?.directJobpost ?? false;
        const internship = await Internship_1.default.create({
            title,
            company: agencyProfile.companyName,
            location,
            category,
            description,
            stipend,
            duration,
            skills: Array.isArray(skills) ? skills : [],
            requirements: Array.isArray(requirements) ? requirements : [],
            perks: Array.isArray(perks) ? perks : [],
            status: directJobpost ? "Active" : "Pending",
            postedBy: req.user.id,
            organization: agencyProfile._id,
            isDirectPost: directJobpost,
            country,
            placementLocation,
            medicalOwnership,
            medicalFacilityType,
            medicalAcademicStatus,
            startDate,
            endDate,
        });
        res.status(201).json({
            success: true,
            message: directJobpost
                ? "Internship posted successfully."
                : "Internship posted and awaiting admin approval.",
            internship,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to create internship",
        });
    }
};
exports.createAgencyInternship = createAgencyInternship;
const getAgencyInternships = async (req, res) => {
    try {
        const internships = await Internship_1.default.find({ postedBy: req.user.id })
            .sort({ createdAt: -1 })
            .lean();
        res.json({ success: true, internships });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch internships",
        });
    }
};
exports.getAgencyInternships = getAgencyInternships;
const getAgencyInternshipApplications = async (req, res) => {
    try {
        const { internshipId } = req.params;
        // Verify ownership
        const internship = await Internship_1.default.findOne({
            _id: internshipId,
            postedBy: req.user.id,
        });
        if (!internship) {
            res
                .status(404)
                .json({
                success: false,
                message: "Internship not found or unauthorized",
            });
            return;
        }
        const applications = await InternshipApplication_1.default.find({ internshipId })
            .populate("studentId", "name email phone")
            .sort({ createdAt: -1 })
            .lean();
        res.json({ success: true, applications });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch applications",
        });
    }
};
exports.getAgencyInternshipApplications = getAgencyInternshipApplications;
const updateAgencyApplicationStatus = async (req, res) => {
    try {
        const { appId } = req.params;
        const { status } = req.body;
        if (!["Shortlisted", "Rejected"].includes(status)) {
            res
                .status(400)
                .json({ success: false, message: "Invalid application status value" });
            return;
        }
        const application = await InternshipApplication_1.default.findById(appId);
        if (!application) {
            res
                .status(404)
                .json({ success: false, message: "Application not found" });
            return;
        }
        // Verify ownership of the internship
        const internship = await Internship_1.default.findOne({
            _id: application.internshipId,
            postedBy: req.user.id,
        });
        if (!internship) {
            res
                .status(403)
                .json({ success: false, message: "Unauthorized operation" });
            return;
        }
        application.status = status;
        await application.save();
        res.json({
            success: true,
            message: `Application status updated to ${status}.`,
            application,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to update application status",
        });
    }
};
exports.updateAgencyApplicationStatus = updateAgencyApplicationStatus;
// ─── Admin Operations ─────────────────────────────────────────────────────────
const getAdminInternships = async (req, res) => {
    try {
        const internships = await Internship_1.default.find().sort({ createdAt: -1 }).lean();
        // Query Jobs collection where jobType is Internship
        const jobsAsInternships = await Job_1.default.find({ jobType: "Internship" })
            .sort({ createdAt: -1 })
            .lean();
        const mappedJobs = jobsAsInternships.map((j) => ({
            _id: j._id,
            title: j.title,
            company: j.company,
            location: j.location,
            category: j.category,
            description: j.description,
            stipend: j.salary || "Not Specified",
            duration: j.experience || "3-6 Months",
            skills: j.skills || [],
            requirements: j.requirements || [],
            perks: j.benefits || [],
            fee: 0,
            status: j.status,
            postedBy: j.postedBy,
            organization: j.organization,
            createdAt: j.createdAt,
            updatedAt: j.updatedAt,
        }));
        const combined = [...internships, ...mappedJobs].sort((a, b) => {
            const timeA = new Date(a.createdAt).getTime();
            const timeB = new Date(b.createdAt).getTime();
            return timeB - timeA;
        });
        res.json({ success: true, internships: combined });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch internships",
        });
    }
};
exports.getAdminInternships = getAdminInternships;
const approveInternship = async (req, res) => {
    try {
        const { id } = req.params;
        const { fee } = req.body;
        const internship = await Internship_1.default.findById(id);
        if (!internship) {
            res.status(404).json({ success: false, message: "Internship not found" });
            return;
        }
        internship.status = "Active";
        internship.fee = typeof fee === "number" ? fee : 0;
        await internship.save();
        res.json({
            success: true,
            message: "Internship approved successfully.",
            internship,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to approve internship",
        });
    }
};
exports.approveInternship = approveInternship;
const getAdminWaiverRequests = async (req, res) => {
    try {
        const applications = await InternshipApplication_1.default.find({
            "waiverRequest.requested": true,
            "waiverRequest.status": "Pending",
        })
            .populate("studentId", "name email phone")
            .sort({ updatedAt: -1 })
            .lean();
        const populatedApps = await Promise.all(applications.map(async (app) => {
            let internship = await Internship_1.default.findById(app.internshipId)
                .select("title company fee")
                .lean();
            if (!internship) {
                const job = await Job_1.default.findById(app.internshipId)
                    .select("title company")
                    .lean();
                if (job) {
                    internship = {
                        _id: job._id,
                        title: job.title,
                        company: job.company,
                        fee: 0,
                    };
                }
            }
            return {
                ...app,
                internshipId: internship || app.internshipId,
            };
        }));
        res.json({ success: true, applications: populatedApps });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch waiver requests",
        });
    }
};
exports.getAdminWaiverRequests = getAdminWaiverRequests;
const decideWaiverRequest = async (req, res) => {
    try {
        const { appId } = req.params;
        const { action, reducedFee, adminComments } = req.body;
        if (!["approve", "reject"].includes(action)) {
            res.status(400).json({ success: false, message: "Invalid action value" });
            return;
        }
        const application = await InternshipApplication_1.default.findById(appId);
        if (!application) {
            res
                .status(404)
                .json({ success: false, message: "Application not found" });
            return;
        }
        if (action === "approve") {
            const reduction = typeof reducedFee === "number" ? Math.max(0, reducedFee) : 0;
            application.finalFee = reduction;
            application.waiverRequest = {
                requested: true,
                reason: application.waiverRequest?.reason ?? "",
                status: "Approved",
                requestedAt: application.waiverRequest?.requestedAt,
                reviewedAt: new Date(),
                reducedFee: reduction,
                adminComments: adminComments ?? "",
            };
            if (reduction === 0) {
                application.status = "Registered"; // Free/fully waived registration is directly Registered
            }
            else {
                application.status = "Pending Payment"; // Student still needs to pay the reduced fee
            }
        }
        else {
            application.finalFee = application.originalFee;
            application.waiverRequest = {
                requested: true,
                reason: application.waiverRequest?.reason ?? "",
                status: "Rejected",
                requestedAt: application.waiverRequest?.requestedAt,
                reviewedAt: new Date(),
                reducedFee: 0,
                adminComments: adminComments ?? "",
            };
            application.status = "Pending Payment";
        }
        await application.save();
        res.json({
            success: true,
            message: `Waiver request ${action}d successfully.`,
            application,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to decide waiver request",
        });
    }
};
exports.decideWaiverRequest = decideWaiverRequest;
// ─── Student Operations ───────────────────────────────────────────────────────
const getStudentInternships = async (req, res) => {
    try {
        const { search, location, category } = req.query;
        const filter = { status: "Active" };
        if (location && location !== "all") {
            filter.location = { $regex: location, $options: "i" };
        }
        if (category && category !== "all") {
            filter.category = { $regex: category, $options: "i" };
        }
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { company: { $regex: search, $options: "i" } },
            ];
        }
        const internships = await Internship_1.default.find(filter)
            .sort({ createdAt: -1 })
            .lean();
        // Query Jobs collection where jobType is Internship
        const jobFilter = {
            jobType: "Internship",
            status: "Active",
        };
        if (location && location !== "all") {
            jobFilter.location = { $regex: location, $options: "i" };
        }
        if (category && category !== "all") {
            jobFilter.category = { $regex: category, $options: "i" };
        }
        if (search) {
            jobFilter.$or = [
                { title: { $regex: search, $options: "i" } },
                { company: { $regex: search, $options: "i" } },
            ];
        }
        const jobsAsInternships = await Job_1.default.find(jobFilter)
            .sort({ createdAt: -1 })
            .lean();
        const mappedJobs = jobsAsInternships.map((j) => {
            const companyVal = j.isDirectPost ? j.company : undefined;
            return {
                _id: j._id,
                title: j.title,
                ...(companyVal !== undefined && { company: companyVal }),
                location: j.location,
                category: j.category,
                description: j.description,
                stipend: j.salary || "Not Specified",
                duration: j.experience || "3-6 Months",
                skills: j.skills || [],
                requirements: j.requirements || [],
                perks: j.benefits || [],
                fee: 0,
                status: j.status,
                postedBy: j.postedBy,
                organization: j.organization,
                isDirectPost: j.isDirectPost,
                country: j.country,
                placementLocation: j.placementLocation,
                medicalOwnership: j.medicalOwnership,
                medicalFacilityType: j.medicalFacilityType,
                medicalAcademicStatus: j.medicalAcademicStatus,
                startDate: j.startDate,
                endDate: j.endDate,
                createdAt: j.createdAt,
                updatedAt: j.updatedAt,
            };
        });
        const sanitisedInternships = internships.map((i) => {
            const copy = { ...i };
            if (!copy.isDirectPost) {
                delete copy.company;
            }
            return copy;
        });
        const combined = [...sanitisedInternships, ...mappedJobs].sort((a, b) => {
            const timeA = new Date(a.createdAt).getTime();
            const timeB = new Date(b.createdAt).getTime();
            return timeB - timeA;
        });
        res.json({ success: true, internships: combined });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch internships",
        });
    }
};
exports.getStudentInternships = getStudentInternships;
const getStudentInternshipById = async (req, res) => {
    try {
        const { id } = req.params;
        let internship = await Internship_1.default.findOne({
            _id: id,
            status: "Active",
        }).lean();
        if (!internship) {
            const job = await Job_1.default.findOne({
                _id: id,
                jobType: "Internship",
                status: "Active",
            }).lean();
            if (job) {
                internship = {
                    _id: job._id,
                    title: job.title,
                    company: job.company,
                    location: job.location,
                    category: job.category,
                    description: job.description,
                    stipend: job.salary || "Not Specified",
                    duration: job.experience || "3-6 Months",
                    skills: job.skills || [],
                    requirements: job.requirements || [],
                    perks: job.benefits || [],
                    fee: 0,
                    status: job.status,
                    postedBy: job.postedBy,
                    organization: job.organization,
                    isDirectPost: job.isDirectPost,
                    country: job.country,
                    placementLocation: job.placementLocation,
                    medicalOwnership: job.medicalOwnership,
                    medicalFacilityType: job.medicalFacilityType,
                    medicalAcademicStatus: job.medicalAcademicStatus,
                    startDate: job.startDate,
                    endDate: job.endDate,
                    createdAt: job.createdAt,
                    updatedAt: job.updatedAt,
                };
            }
        }
        if (!internship) {
            res
                .status(404)
                .json({
                success: false,
                message: "Internship not found or not active",
            });
            return;
        }
        // Sanitise company name if not direct post
        if (!internship.isDirectPost) {
            delete internship.company;
        }
        // Check if student already applied
        const application = await InternshipApplication_1.default.findOne({
            internshipId: id,
            studentId: req.user.id,
        }).lean();
        // Fetch payment history
        const payments = await Payment_1.default.find({
            user: req.user.id,
            internshipId: id,
        }).lean();
        const totalVerifiedPaid = payments
            .filter((p) => p.status === "verified" || p.status === "completed")
            .reduce((sum, p) => sum + p.amount, 0);
        const hasPendingPayment = payments.some((p) => p.status === "pending");
        res.json({
            success: true,
            internship,
            applied: !!application,
            application,
            payments,
            totalVerifiedPaid,
            hasPendingPayment,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch internship details",
        });
    }
};
exports.getStudentInternshipById = getStudentInternshipById;
const getStudentAppliedInternships = async (req, res) => {
    try {
        const applications = await InternshipApplication_1.default.find({
            studentId: req.user.id,
        })
            .populate("paymentId")
            .sort({ createdAt: -1 })
            .lean();
        const populatedApps = await Promise.all(applications.map(async (app) => {
            let internship = await Internship_1.default.findById(app.internshipId).lean();
            if (!internship) {
                const job = await Job_1.default.findById(app.internshipId).lean();
                if (job) {
                    internship = {
                        _id: job._id,
                        title: job.title,
                        company: job.company,
                        location: job.location,
                        category: job.category,
                        description: job.description,
                        stipend: job.salary || "Not Specified",
                        duration: job.experience || "3-6 Months",
                        skills: job.skills || [],
                        requirements: job.requirements || [],
                        perks: job.benefits || [],
                        fee: 0,
                        status: job.status,
                        postedBy: job.postedBy,
                        organization: job.organization,
                        isDirectPost: job.isDirectPost,
                        country: job.country,
                        placementLocation: job.placementLocation,
                        medicalOwnership: job.medicalOwnership,
                        medicalFacilityType: job.medicalFacilityType,
                        medicalAcademicStatus: job.medicalAcademicStatus,
                        createdAt: job.createdAt,
                        updatedAt: job.updatedAt,
                    };
                }
            }
            // Sanitise company name if not direct post
            if (internship && !internship.isDirectPost) {
                delete internship.company;
            }
            // Fetch payment history for this application
            const payments = await Payment_1.default.find({
                user: req.user.id,
                internshipId: app.internshipId,
            }).lean();
            const totalVerifiedPaid = payments
                .filter((p) => p.status === "verified" || p.status === "completed")
                .reduce((sum, p) => sum + p.amount, 0);
            const basePrice = app.finalFee ?? 0;
            const GST_RATE = 0.18;
            const gstAmount = Math.round(basePrice * GST_RATE);
            const totalWithGst = basePrice + gstAmount;
            const remainingBalance = Math.max(0, totalWithGst - totalVerifiedPaid);
            return {
                ...app,
                internshipId: internship || app.internshipId,
                totalVerifiedPaid,
                remainingBalance,
                totalWithGst,
            };
        }));
        res.json({ success: true, applications: populatedApps });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch applied internships",
        });
    }
};
exports.getStudentAppliedInternships = getStudentAppliedInternships;
const applyInternship = async (req, res) => {
    try {
        const { id } = req.params;
        const { resumeUrl, coverLetter } = req.body;
        const resolvedCoverLetter = (coverLetter ?? "").trim();
        if (!resolvedCoverLetter) {
            res
                .status(400)
                .json({ success: false, message: "Cover letter is required." });
            return;
        }
        let internship = await Internship_1.default.findOne({ _id: id, status: "Active" });
        let applicationFee = 0;
        if (!internship) {
            const job = await Job_1.default.findOne({
                _id: id,
                jobType: "Internship",
                status: "Active",
            });
            if (!job) {
                res
                    .status(404)
                    .json({ success: false, message: "Internship not found" });
                return;
            }
            applicationFee = 0;
        }
        else {
            applicationFee = internship.fee ?? 0;
        }
        // Check for existing application
        const existing = await InternshipApplication_1.default.findOne({
            internshipId: id,
            studentId: req.user.id,
        });
        if (existing) {
            res
                .status(400)
                .json({
                success: false,
                message: "You have already applied for this internship.",
            });
            return;
        }
        // Resolve Student details from DB
        const user = await User_1.default.findById(req.user.id).lean();
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        let resolvedName = user.name || "Student";
        let resolvedEmail = user.email || "";
        let resolvedPhone = user.phone || "";
        let resolvedUniversity = "Not Specified";
        let resolvedGraduationYear = "Not Specified";
        {
            const jobseekerProfile = await JobseekerProfile_1.default.findOne({
                user: req.user.id,
            }).lean();
            if (jobseekerProfile) {
                if (jobseekerProfile.phone)
                    resolvedPhone = jobseekerProfile.phone;
                // Try getting university from postgraduate, professionalCourse, or diploma
                if (jobseekerProfile.educationDetails?.postgraduate?.instituteName) {
                    resolvedUniversity =
                        jobseekerProfile.educationDetails.postgraduate.instituteName;
                }
                else if (jobseekerProfile.educationDetails?.professionalCourse?.instituteName) {
                    resolvedUniversity =
                        jobseekerProfile.educationDetails.professionalCourse.instituteName;
                }
                else if (jobseekerProfile.educationDetails?.diploma?.instituteName) {
                    resolvedUniversity =
                        jobseekerProfile.educationDetails.diploma.instituteName;
                }
                // Try getting graduation year
                if (jobseekerProfile.educationDetails?.postgraduate?.yearOfCompletion) {
                    resolvedGraduationYear =
                        jobseekerProfile.educationDetails.postgraduate.yearOfCompletion;
                }
                else if (jobseekerProfile.educationDetails?.professionalCourse
                    ?.yearOfCompletion) {
                    resolvedGraduationYear =
                        jobseekerProfile.educationDetails.professionalCourse
                            .yearOfCompletion;
                }
                else if (jobseekerProfile.educationDetails?.diploma?.yearOfCompletion) {
                    resolvedGraduationYear =
                        jobseekerProfile.educationDetails.diploma.yearOfCompletion;
                }
            }
        }
        // Upload resume file if provided
        const resumeFile = req.files?.resume?.[0];
        let finalResumeUrl = resumeUrl;
        if (resumeFile) {
            finalResumeUrl = await (0, helpers_1.maybeUpload)(resumeFile, "student/internships/resumes");
        }
        const initialStatus = applicationFee === 0 ? "Registered" : "Pending Payment";
        const application = await InternshipApplication_1.default.create({
            internshipId: id,
            studentId: req.user.id,
            applicantName: resolvedName,
            email: resolvedEmail,
            phone: resolvedPhone,
            university: resolvedUniversity,
            graduationYear: resolvedGraduationYear,
            resumeUrl: finalResumeUrl,
            coverLetter: resolvedCoverLetter,
            status: initialStatus,
            originalFee: applicationFee,
            finalFee: applicationFee,
        });
        res.status(201).json({
            success: true,
            message: applicationFee === 0
                ? "Application submitted and registered successfully."
                : "Application submitted. Please complete your registration fee payment.",
            application,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to apply for internship",
        });
    }
};
exports.applyInternship = applyInternship;
const requestWaiver = async (req, res) => {
    try {
        const { appId } = req.params;
        const { reason } = req.body;
        if (req.user.role !== "student") {
            res.status(403).json({ success: false, message: "Only students are allowed to request waivers." });
            return;
        }
        if (!reason || !reason.trim()) {
            res
                .status(400)
                .json({ success: false, message: "Waiver reason is required" });
            return;
        }
        const application = await InternshipApplication_1.default.findOne({
            _id: appId,
            studentId: req.user.id,
        });
        if (!application) {
            res
                .status(404)
                .json({ success: false, message: "Application not found" });
            return;
        }
        if (application.status !== "Pending Payment") {
            res
                .status(400)
                .json({
                success: false,
                message: "Waiver can only be requested for pending payments.",
            });
            return;
        }
        application.waiverRequest = {
            requested: true,
            reason,
            status: "Pending",
            requestedAt: new Date(),
            reducedFee: 0,
            adminComments: "",
        };
        await application.save();
        res.json({
            success: true,
            message: "Waiver request submitted successfully.",
            application,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to request waiver",
        });
    }
};
exports.requestWaiver = requestWaiver;
const checkoutInternship = async (req, res) => {
    try {
        const { id } = req.params; // internshipId
        const { amount, utrNumber } = req.body;
        if (!amount) {
            res.status(400).json({ success: false, message: "Amount is required" });
            return;
        }
        if (!utrNumber || !utrNumber.trim()) {
            res
                .status(400)
                .json({ success: false, message: "UTR / Transaction ID is required" });
            return;
        }
        const application = await InternshipApplication_1.default.findOne({
            internshipId: id,
            studentId: req.user.id,
        });
        if (!application) {
            res
                .status(404)
                .json({ success: false, message: "Application not found" });
            return;
        }
        // Calculate total verified payments
        const verifiedPayments = await Payment_1.default.find({
            user: req.user.id,
            internshipId: id,
            status: "verified",
            type: "internship",
        });
        const totalVerifiedPaid = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);
        const basePrice = application.finalFee ?? 0;
        const GST_RATE = 0.18;
        const gstAmount = Math.round(basePrice * GST_RATE);
        const totalWithGst = basePrice + gstAmount;
        if (totalVerifiedPaid >= totalWithGst) {
            res.status(400).json({
                success: false,
                message: "You have already paid the full amount for this internship.",
            });
            return;
        }
        const remainingBalance = totalWithGst - totalVerifiedPaid;
        if (Number(amount) > remainingBalance) {
            res.status(400).json({
                success: false,
                message: `Amount exceeds the remaining balance of ₹${remainingBalance}.`,
            });
            return;
        }
        // Check for existing pending payment
        const existingPayment = await Payment_1.default.findOne({
            user: req.user.id,
            internshipId: id,
            status: "pending",
        });
        if (existingPayment) {
            res
                .status(400)
                .json({
                success: false,
                message: "You have a pending payment request. Please wait for admin approval.",
            });
            return;
        }
        const receiptFile = req.files?.receipt?.[0];
        if (!receiptFile) {
            res
                .status(400)
                .json({
                success: false,
                message: "Payment receipt screenshot is required",
            });
            return;
        }
        const receiptUrl = await (0, helpers_1.maybeUpload)(receiptFile, "student/receipts");
        if (!receiptUrl) {
            res
                .status(500)
                .json({ success: false, message: "Failed to upload payment receipt" });
            return;
        }
        const payment = await Payment_1.default.create({
            user: req.user.id,
            amount: Number(amount),
            utrNumber: utrNumber.trim(),
            receiptUrl,
            status: "pending",
            type: "internship",
            internshipId: id,
        });
        // Link this pending payment to the application so the frontend knows a payment was attempted
        application.paymentId = payment._id;
        await application.save();
        // Send payment submission notification
        try {
            const user = await User_1.default.findById(req.user.id);
            if (user) {
                const internship = await Internship_1.default.findById(id).lean();
                const internshipTitle = internship?.title || "Internship Program";
                const { sendPaymentSubmitSMS, sendPaymentSubmitEmail, } = require("../services/msg91");
                const notificationVars = {
                    name: user.name || "User",
                    amount: Number(amount),
                    item: internshipTitle,
                };
                if (user.phone) {
                    await sendPaymentSubmitSMS(user.phone, notificationVars);
                }
                if (user.email) {
                    await sendPaymentSubmitEmail(user.email, notificationVars);
                }
            }
        }
        catch (err) {
            console.warn(`[Checkout Notification Error] Failed to send submission notifications: ${err.message}`);
        }
        res.status(201).json({
            success: true,
            message: "Checkout submitted successfully. Awaiting admin verification.",
            payment,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to complete internship checkout",
        });
    }
};
exports.checkoutInternship = checkoutInternship;
const updateInternship = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, location, category, description, stipend, duration, skills, requirements, perks, fee, status, country, placementLocation, medicalOwnership, medicalFacilityType, medicalAcademicStatus, } = req.body;
        const internship = await Internship_1.default.findById(id);
        if (!internship) {
            res.status(404).json({ success: false, message: "Internship not found" });
            return;
        }
        // Verify ownership if role is agency
        if (req.user.role === "agency" &&
            internship.postedBy?.toString() !== req.user.id) {
            res
                .status(403)
                .json({ success: false, message: "Unauthorized operation" });
            return;
        }
        if (title !== undefined)
            internship.title = title;
        if (location !== undefined)
            internship.location = location;
        if (category !== undefined)
            internship.category = category;
        if (description !== undefined)
            internship.description = description;
        if (stipend !== undefined)
            internship.stipend = stipend;
        if (duration !== undefined)
            internship.duration = duration;
        if (skills !== undefined)
            internship.skills = Array.isArray(skills) ? skills : [];
        if (requirements !== undefined)
            internship.requirements = Array.isArray(requirements) ? requirements : [];
        if (perks !== undefined)
            internship.perks = Array.isArray(perks) ? perks : [];
        if (country !== undefined)
            internship.country = country;
        if (placementLocation !== undefined)
            internship.placementLocation = placementLocation;
        if (medicalOwnership !== undefined)
            internship.medicalOwnership = medicalOwnership;
        if (medicalFacilityType !== undefined)
            internship.medicalFacilityType = medicalFacilityType;
        if (medicalAcademicStatus !== undefined)
            internship.medicalAcademicStatus = medicalAcademicStatus;
        // Admin-only fields
        if (req.user.role === "admin") {
            if (fee !== undefined)
                internship.fee = typeof fee === "number" ? fee : Number(fee) || 0;
        }
        // Status update
        if (status !== undefined) {
            internship.status = status;
        }
        await internship.save();
        res.json({
            success: true,
            message: "Internship updated successfully.",
            internship,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to update internship",
        });
    }
};
exports.updateInternship = updateInternship;
const deleteInternship = async (req, res) => {
    try {
        const { id } = req.params;
        const internship = await Internship_1.default.findById(id);
        if (!internship) {
            res.status(404).json({ success: false, message: "Internship not found" });
            return;
        }
        // Verify ownership if role is agency
        if (req.user.role === "agency" &&
            internship.postedBy?.toString() !== req.user.id) {
            res
                .status(403)
                .json({ success: false, message: "Unauthorized operation" });
            return;
        }
        await Internship_1.default.findByIdAndDelete(id);
        await InternshipApplication_1.default.deleteMany({ internshipId: id });
        res.json({
            success: true,
            message: "Internship and associated applications deleted successfully.",
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to delete internship",
        });
    }
};
exports.deleteInternship = deleteInternship;
// ─── Admin Internship Applications Operations ────────────────────────────────
const getAdminInternshipApplications = async (req, res) => {
    try {
        const { id } = req.params; // internshipId
        const internship = await Internship_1.default.findById(id).lean();
        if (!internship) {
            // check Job collection in case it is loaded under Jobs with jobType=Internship
            const job = await Job_1.default.findById(id).lean();
            if (!job) {
                res
                    .status(404)
                    .json({ success: false, message: "Internship program not found" });
                return;
            }
            // Map job to expected internship shape
            const mapped = {
                _id: job._id,
                title: job.title,
                company: job.company,
                location: job.location,
                fee: 0,
                status: job.status,
            };
            const applications = await InternshipApplication_1.default.find({
                internshipId: id,
            })
                .populate("studentId", "name email phone")
                .populate("paymentId")
                .sort({ createdAt: -1 })
                .lean();
            res.json({ success: true, internship: mapped, applications });
            return;
        }
        const applications = await InternshipApplication_1.default.find({ internshipId: id })
            .populate("studentId", "name email phone")
            .populate("paymentId")
            .sort({ createdAt: -1 })
            .lean();
        res.json({ success: true, internship, applications });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to fetch admin internship applications",
        });
    }
};
exports.getAdminInternshipApplications = getAdminInternshipApplications;
const updateAdminApplicationStatus = async (req, res) => {
    try {
        const { appId } = req.params;
        const { status } = req.body; // e.g. "Applied" | "Pending Payment" | "Registered" | "Rejected" | "Shortlisted"
        if (![
            "Applied",
            "Pending Payment",
            "Registered",
            "Rejected",
            "Shortlisted",
            "Completed",
        ].includes(status)) {
            res
                .status(400)
                .json({ success: false, message: "Invalid application status value" });
            return;
        }
        const application = await InternshipApplication_1.default.findById(appId);
        if (!application) {
            res
                .status(404)
                .json({ success: false, message: "Application not found" });
            return;
        }
        application.status = status;
        await application.save();
        res.json({
            success: true,
            message: `Application status updated to ${status} successfully.`,
            application,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({
            success: false,
            message: error.message || "Failed to update application status",
        });
    }
};
exports.updateAdminApplicationStatus = updateAdminApplicationStatus;
//# sourceMappingURL=internshipController.js.map