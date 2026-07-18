"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.completeRegistration = exports.saveDocuments = exports.saveSkills = exports.saveCategoryDetails = exports.saveExperience = exports.saveEducationDetails = exports.savePaymentDetails = exports.savePersonalDetails = exports.verifyEmailOtp = exports.sendEmailOtp = exports.verifyMobileOtp = exports.sendMobileOtp = exports.getRegistrationStatus = void 0;
const Payment_1 = __importDefault(require("../../models/Payment"));
const User_1 = __importDefault(require("../../models/User"));
const helpers_1 = require("./helpers");
const msg91_1 = require("../../services/msg91");
// ─── GET /api/jobseeker/registration ────────────────────────────────────────
const getRegistrationStatus = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        let registrationStep = profile.registrationStep;
        if (registrationStep >= 2 && !(0, helpers_1.isStep1ProfileValid)(profile)) {
            registrationStep = 1;
            profile.registrationStep = 1;
            await profile.save();
        }
        const profileObj = profile.toObject();
        if (profileObj.workExperience) {
            profileObj.workExperience = (0, helpers_1.sortExperience)(profileObj.workExperience);
        }
        res.json({
            success: true,
            registrationStep,
            registrationCompleted: profile.registrationCompleted,
            profile: profileObj,
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getRegistrationStatus = getRegistrationStatus;
// ─── POST /api/jobseeker/registration/send-otp ──────────────────────────────
const sendMobileOtp = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { mobile } = req.body;
        if (!mobile || mobile.trim().length !== 10) {
            res
                .status(400)
                .json({
                success: false,
                message: "Valid 10-digit mobile number is required",
            });
            return;
        }
        // Check if phone number is already registered by another user
        const existingUser = await User_1.default.findOne({
            phone: mobile,
            _id: { $ne: req.user.id },
        });
        if (existingUser) {
            res
                .status(409)
                .json({
                success: false,
                message: "Mobile number is already registered",
            });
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
        console.log(`[SMS OTP] Mobile OTP for jobseeker ${req.user.id} (${mobile}): ${localOtp}`);
        profile.phone = mobile;
        profile.phoneOtp = localOtp;
        profile.phoneOtpExpiry = expiry;
        profile.isPhoneVerified = false;
        await profile.save();
        res.json({ success: true, message: "OTP sent successfully" });
    }
    catch (err) {
        console.error("sendMobileOtp error:", err);
        res
            .status(500)
            .json({ success: false, message: err.message || "Server error" });
    }
};
exports.sendMobileOtp = sendMobileOtp;
// ─── POST /api/jobseeker/registration/verify-otp ────────────────────────────
const verifyMobileOtp = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { otp } = req.body;
        if (!otp) {
            res.status(400).json({ success: false, message: "OTP is required" });
            return;
        }
        if (!profile.phone) {
            res
                .status(400)
                .json({
                success: false,
                message: "No mobile number on file. Please send OTP first.",
            });
            return;
        }
        if (!profile.phoneOtp || !profile.phoneOtpExpiry) {
            res
                .status(400)
                .json({ success: false, message: "No OTP sent for this number" });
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
        res.json({
            success: true,
            message: "Mobile number verified successfully",
            profile,
        });
    }
    catch (err) {
        console.error("verifyMobileOtp error:", err);
        res
            .status(400)
            .json({
            success: false,
            message: err.message || "OTP verification failed",
        });
    }
};
exports.verifyMobileOtp = verifyMobileOtp;
// ─── POST /api/jobseeker/registration/send-email-otp ────────────────────────
const sendEmailOtp = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            res.status(400).json({ success: false, message: "Email is required" });
            return;
        }
        // Check if email is already registered by another user
        const existingUser = await User_1.default.findOne({
            email: email.toLowerCase(),
            _id: { $ne: req.user.id },
        });
        if (existingUser) {
            res
                .status(409)
                .json({
                success: false,
                message: "Email is already in use by another account",
            });
            return;
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        // Store in User document
        await User_1.default.findByIdAndUpdate(req.user.id, {
            emailOtp: otp,
            emailOtpExpiry: expiry,
        });
        try {
            await (0, msg91_1.sendEmailOtpViaMSG91)(email, otp);
        }
        catch (err) {
            console.warn(`[EMAIL OTP MSG91 FALLBACK] Failed to send email via MSG91 for ${email}: ${err.message}. Falling back to console OTP.`);
        }
        // Print to console fallback (always logged so devs/testers can see it regardless of MSG91 state)
        console.log(`[EMAIL OTP] Email OTP for user ${req.user.id} (${email}): ${otp}`);
        res.json({ success: true, message: "OTP sent successfully" });
    }
    catch (err) {
        console.error("sendEmailOtp error:", err);
        res
            .status(500)
            .json({ success: false, message: err.message || "Server error" });
    }
};
exports.sendEmailOtp = sendEmailOtp;
// ─── POST /api/jobseeker/registration/verify-email-otp ────────────────────
const verifyEmailOtp = async (req, res) => {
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
            res
                .status(400)
                .json({
                success: false,
                message: "No OTP sent for this email address",
            });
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
        console.error("verifyEmailOtp error:", err);
        res
            .status(400)
            .json({
            success: false,
            message: err.message || "OTP verification failed",
        });
    }
};
exports.verifyEmailOtp = verifyEmailOtp;
// ─── PUT /api/jobseeker/registration/personal ────────────────────────────────
const savePersonalDetails = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { firstName, lastName, fatherFirstName, fatherLastName, dateOfBirth, address, district, state, pinCode, mobile, category, } = req.body;
        if (!firstName ||
            !fatherFirstName ||
            !fatherLastName ||
            !dateOfBirth ||
            !address ||
            !district ||
            !state ||
            !pinCode ||
            !mobile ||
            !category) {
            res
                .status(400)
                .json({
                success: false,
                message: "All required fields must be filled",
            });
            return;
        }
        if (!profile.isPhoneVerified || profile.phone !== mobile) {
            res
                .status(400)
                .json({
                success: false,
                message: "Mobile number must be verified before proceeding",
            });
            return;
        }
        const aadhaarUrl = await (0, helpers_1.maybeUpload)(req.files?.aadhaar?.[0], "jobseeker/aadhaar");
        Object.assign(profile, {
            firstName,
            lastName,
            fatherFirstName,
            fatherLastName,
            dateOfBirth,
            address,
            district,
            state,
            pinCode,
            phone: mobile,
            socialCategory: category,
            ...(aadhaarUrl && { aadhaarUrl }),
            registrationStep: Math.max(profile.registrationStep, 2),
        });
        await profile.save();
        // Sync User display name from firstName and lastName
        if (firstName) {
            const name = lastName
                ? `${firstName} ${lastName}`.trim()
                : firstName.trim();
            await User_1.default.findByIdAndUpdate(req.user.id, { name });
        }
        res.json({ success: true, message: "Personal details saved", profile });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.savePersonalDetails = savePersonalDetails;
// ─── PUT /api/jobseeker/registration/payment ─────────────────────────────────
const savePaymentDetails = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { utrNumber } = req.body;
        if (!utrNumber?.trim()) {
            res
                .status(400)
                .json({ success: false, message: "UTR number is required" });
            return;
        }
        const receiptUrl = await (0, helpers_1.maybeUpload)(req.files?.receipt?.[0], "jobseeker/receipts");
        // Create a new Payment record instead of overwriting existing ones
        await Payment_1.default.create({
            user: req.user.id,
            utrNumber,
            amount: 1180,
            type: "registration",
            status: "pending",
            ...(receiptUrl && { receiptUrl }),
        });
        Object.assign(profile, {
            utrNumber,
            ...(receiptUrl && { paymentReceiptUrl: receiptUrl }),
            registrationStep: Math.max(profile.registrationStep, 3),
        });
        await profile.save();
        res.json({ success: true, message: "Payment details saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.savePaymentDetails = savePaymentDetails;
// ─── PUT /api/jobseeker/registration/education ───────────────────────────────
const saveEducationDetails = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const education = JSON.parse(req.body.education || "{}");
        const files = req.files;
        const uploadCert = async (field, folder) => (0, helpers_1.maybeUpload)(files?.[field]?.[0], `jobseeker/education/${folder}`);
        const [hsCert, intCert, diplCert, profCert, pgCert] = await Promise.all([
            uploadCert("highSchoolCert", "highschool"),
            uploadCert("intermediateCert", "intermediate"),
            uploadCert("diplomaCert", "diploma"),
            uploadCert("professionalCert", "professional"),
            uploadCert("postgraduateCert", "postgraduate"),
        ]);
        profile.educationDetails = {
            highSchool: {
                ...education.highSchool,
                ...(hsCert && { certificateUrl: hsCert }),
            },
            intermediate: {
                ...education.intermediate,
                ...(intCert && { certificateUrl: intCert }),
            },
            diploma: {
                ...education.diploma,
                ...(diplCert && { certificateUrl: diplCert }),
            },
            professionalCourse: {
                ...education.professionalCourse,
                ...(profCert && { certificateUrl: profCert }),
            },
            postgraduate: {
                ...education.postgraduate,
                ...(pgCert && { certificateUrl: pgCert }),
            },
        };
        profile.registrationStep = Math.max(profile.registrationStep, 4);
        profile.markModified("educationDetails");
        await profile.save();
        res.json({ success: true, message: "Education details saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.saveEducationDetails = saveEducationDetails;
// ─── PUT /api/jobseeker/registration/experience ──────────────────────────────
const saveExperience = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { experience } = req.body;
        profile.workExperience = Array.isArray(experience)
            ? experience
            : JSON.parse(experience || "[]");
        profile.registrationStep = Math.max(profile.registrationStep, 5);
        await profile.save();
        res.json({ success: true, message: "Experience saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.saveExperience = saveExperience;
// ─── PUT /api/jobseeker/registration/category ────────────────────────────────
const saveCategoryDetails = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { jobCategories, preferredLocations, expectedSalary, noticePeriod } = req.body;
        Object.assign(profile, {
            jobCategories: Array.isArray(jobCategories)
                ? jobCategories
                : JSON.parse(jobCategories || "[]"),
            preferredLocations: Array.isArray(preferredLocations)
                ? preferredLocations
                : JSON.parse(preferredLocations || "[]"),
            expectedSalary,
            noticePeriod,
            registrationStep: Math.max(profile.registrationStep, 6),
        });
        await profile.save();
        res.json({ success: true, message: "Job preferences saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.saveCategoryDetails = saveCategoryDetails;
// ─── PUT /api/jobseeker/registration/skills ──────────────────────────────────
const saveSkills = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const { skills, languages, educationDetails } = req.body;
        Object.assign(profile, {
            skills: Array.isArray(skills) ? skills : JSON.parse(skills || "[]"),
            languages: Array.isArray(languages)
                ? languages
                : JSON.parse(languages || "[]"),
            registrationStep: Math.max(profile.registrationStep, 7),
        });
        if (educationDetails) {
            profile.educationDetails = {
                ...profile.educationDetails,
                postgraduate: {
                    ...profile.educationDetails?.postgraduate,
                    ...educationDetails.postgraduate,
                },
            };
            profile.markModified("educationDetails");
        }
        await profile.save();
        res.json({ success: true, message: "Skills saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.saveSkills = saveSkills;
// ─── PUT /api/jobseeker/registration/documents ───────────────────────────────
const saveDocuments = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        const files = req.files;
        // Academic Certificates (resume field)
        let resumeUrls = [];
        if (req.body.keptResumeUrls) {
            try {
                resumeUrls = JSON.parse(req.body.keptResumeUrls);
            }
            catch (err) {
                console.error("Error parsing keptResumeUrls", err);
            }
        }
        if (files?.resume && files.resume.length > 0) {
            const urls = await Promise.all(files.resume.map((f) => (0, helpers_1.maybeUpload)(f, "jobseeker/certificates")));
            resumeUrls = [...resumeUrls, ...urls.filter(Boolean)];
        }
        // Experience Certificates
        let experienceCertificatesUrls = [];
        if (req.body.keptExperienceCertificatesUrls) {
            try {
                experienceCertificatesUrls = JSON.parse(req.body.keptExperienceCertificatesUrls);
            }
            catch (err) {
                console.error("Error parsing keptExperienceCertificatesUrls", err);
            }
        }
        if (files?.experienceCertificates &&
            files.experienceCertificates.length > 0) {
            const urls = await Promise.all(files.experienceCertificates.map((f) => (0, helpers_1.maybeUpload)(f, "jobseeker/experienceCertificates")));
            experienceCertificatesUrls = [
                ...experienceCertificatesUrls,
                ...urls.filter(Boolean),
            ];
        }
        // Additional Documents
        let additionalDocumentsUrls = [];
        if (req.body.keptAdditionalDocumentsUrls) {
            try {
                additionalDocumentsUrls = JSON.parse(req.body.keptAdditionalDocumentsUrls);
            }
            catch (err) {
                console.error("Error parsing keptAdditionalDocumentsUrls", err);
            }
        }
        if (files?.additionalDocuments && files.additionalDocuments.length > 0) {
            const urls = await Promise.all(files.additionalDocuments.map((f) => (0, helpers_1.maybeUpload)(f, "jobseeker/additionalDocuments")));
            additionalDocumentsUrls = [
                ...additionalDocumentsUrls,
                ...urls.filter(Boolean),
            ];
        }
        const [photoUrl, signatureUrl] = await Promise.all([
            (0, helpers_1.maybeUpload)(files?.photo?.[0], "jobseeker/photos"),
            (0, helpers_1.maybeUpload)(files?.signature?.[0], "jobseeker/signatures"),
        ]);
        if (req.body.keptResumeUrls !== undefined ||
            (files?.resume && files.resume.length > 0)) {
            profile.resumeUrl = JSON.stringify(resumeUrls);
        }
        if (req.body.keptExperienceCertificatesUrls !== undefined ||
            (files?.experienceCertificates && files.experienceCertificates.length > 0)) {
            profile.experienceCertificatesUrl = JSON.stringify(experienceCertificatesUrls);
        }
        if (req.body.keptAdditionalDocumentsUrls !== undefined ||
            (files?.additionalDocuments && files.additionalDocuments.length > 0)) {
            profile.additionalDocumentsUrl = JSON.stringify(additionalDocumentsUrls);
        }
        if (photoUrl)
            profile.photoUrl = photoUrl;
        if (signatureUrl)
            profile.signatureUrl = signatureUrl;
        profile.registrationStep = Math.max(profile.registrationStep, 8);
        await profile.save();
        res.json({ success: true, message: "Documents saved" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.saveDocuments = saveDocuments;
// ─── POST /api/jobseeker/registration/complete ───────────────────────────────
const completeRegistration = async (req, res) => {
    try {
        const profile = await (0, helpers_1.getProfile)(req.user.id);
        if (!profile) {
            res.status(404).json({ success: false, message: "Profile not found" });
            return;
        }
        profile.registrationCompleted = true;
        profile.registrationStep = 8;
        await profile.save();
        res.json({ success: true, message: "Registration completed successfully" });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.completeRegistration = completeRegistration;
//# sourceMappingURL=registrationController.js.map