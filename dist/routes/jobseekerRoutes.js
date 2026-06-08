"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const upload_1 = require("../middleware/upload");
const registrationController_1 = require("../controllers/jobseeker/registrationController");
const profileController_1 = require("../controllers/jobseeker/profileController");
const jobController_1 = require("../controllers/jobseeker/jobController");
const notificationController_1 = require("../controllers/jobseeker/notificationController");
const router = (0, express_1.Router)();
router.use(auth_1.protect, (0, auth_1.requireRole)("jobseeker", "student"));
router.get("/registration", registrationController_1.getRegistrationStatus);
router.post("/registration/send-otp", registrationController_1.sendMobileOtp);
router.post("/registration/verify-otp", registrationController_1.verifyMobileOtp);
router.post("/registration/send-email-otp", registrationController_1.sendEmailOtp);
router.post("/registration/verify-email-otp", registrationController_1.verifyEmailOtp);
router.put("/registration/personal", upload_1.upload.fields([{ name: "aadhaar", maxCount: 1 }]), registrationController_1.savePersonalDetails);
router.put("/registration/payment", upload_1.upload.fields([{ name: "receipt", maxCount: 1 }]), registrationController_1.savePaymentDetails);
router.put("/registration/education", upload_1.upload.fields([
    { name: "highSchoolCert", maxCount: 1 },
    { name: "intermediateCert", maxCount: 1 },
    { name: "diplomaCert", maxCount: 1 },
    { name: "professionalCert", maxCount: 1 },
    { name: "postgraduateCert", maxCount: 1 },
]), registrationController_1.saveEducationDetails);
router.put("/registration/experience", registrationController_1.saveExperience);
router.put("/registration/category", registrationController_1.saveCategoryDetails);
router.put("/registration/skills", registrationController_1.saveSkills);
router.put("/registration/documents", upload_1.upload.fields([
    { name: "resume", maxCount: 20 },
    { name: "photo", maxCount: 1 },
    { name: "signature", maxCount: 1 },
    { name: "experienceCertificates", maxCount: 20 },
    { name: "additionalDocuments", maxCount: 20 },
]), registrationController_1.saveDocuments);
router.post("/registration/complete", registrationController_1.completeRegistration);
// Dashboard stats
router.get("/dashboard", jobController_1.getJobseekerDashboard);
router.get("/profile", profileController_1.getJobseekerProfile);
router.patch("/profile", upload_1.upload.fields([{ name: "photo", maxCount: 1 }]), profileController_1.updateProfile);
router.post("/profile/change-password", profileController_1.changePassword);
// Job browsing (recommended must be registered before /:id)
router.get("/jobs/recommended", jobController_1.getRecommendedJobs);
router.get("/jobs/:id", jobController_1.getJobseekerJobById);
// Job application
router.post("/jobs/:id/apply", upload_1.upload.fields([{ name: "resume", maxCount: 1 }]), jobController_1.applyForJob);
// Applications tracking
router.get("/applications", jobController_1.getJobseekerApplications);
router.delete("/applications/:id", jobController_1.withdrawApplication);
// Notifications
router.get("/notifications", notificationController_1.getNotifications);
router.post("/notifications/read-all", notificationController_1.markAllNotificationsAsRead);
router.patch("/notifications/:id/read", notificationController_1.markNotificationAsRead);
exports.default = router;
//# sourceMappingURL=jobseekerRoutes.js.map