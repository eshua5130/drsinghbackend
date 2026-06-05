import { Router } from "express";
import { protect, requireRole } from "../middleware/auth";
import { upload } from "../middleware/upload";
import {
  getRegistrationStatus,
  sendMobileOtp,
  verifyMobileOtp,
  sendEmailOtp,
  verifyEmailOtp,
  savePersonalDetails,
  savePaymentDetails,
  saveEducationDetails,
  saveExperience,
  saveCategoryDetails,
  saveSkills,
  saveDocuments,
  completeRegistration,
} from "../controllers/jobseeker/registrationController";
import {
  getJobseekerProfile,
  updateProfile,
  changePassword,
} from "../controllers/jobseeker/profileController";
import {
  getRecommendedJobs,
  getJobseekerJobById,
  applyForJob,
  getJobseekerApplications,
  withdrawApplication,
  getJobseekerDashboard,
} from "../controllers/jobseeker/jobController";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/jobseeker/notificationController";

const router = Router();

router.use(protect, requireRole("jobseeker", "student"));

router.get("/registration", getRegistrationStatus);
router.post("/registration/send-otp", sendMobileOtp);
router.post("/registration/verify-otp", verifyMobileOtp);
router.post("/registration/send-email-otp", sendEmailOtp);
router.post("/registration/verify-email-otp", verifyEmailOtp);

router.put(
  "/registration/personal",
  upload.fields([{ name: "aadhaar", maxCount: 1 }]),
  savePersonalDetails,
);

router.put(
  "/registration/payment",
  upload.fields([{ name: "receipt", maxCount: 1 }]),
  savePaymentDetails,
);

router.put(
  "/registration/education",
  upload.fields([
    { name: "highSchoolCert",   maxCount: 1 },
    { name: "intermediateCert", maxCount: 1 },
    { name: "diplomaCert",      maxCount: 1 },
    { name: "professionalCert", maxCount: 1 },
    { name: "postgraduateCert", maxCount: 1 },
  ]),
  saveEducationDetails,
);

router.put("/registration/experience", saveExperience);
router.put("/registration/category",   saveCategoryDetails);
router.put("/registration/skills",     saveSkills);

router.put(
  "/registration/documents",
  upload.fields([
    { name: "resume",    maxCount: 20 },
    { name: "photo",     maxCount: 1 },
    { name: "signature", maxCount: 1 },
    { name: "experienceCertificates", maxCount: 20 },
    { name: "additionalDocuments",    maxCount: 20 },
  ]),
  saveDocuments,
);

router.post("/registration/complete", completeRegistration);

// Dashboard stats
router.get("/dashboard", getJobseekerDashboard);

router.get("/profile",    getJobseekerProfile);
router.patch("/profile",  upload.fields([{ name: "photo", maxCount: 1 }]), updateProfile);
router.post("/profile/change-password", changePassword);

// Job browsing (recommended must be registered before /:id)
router.get("/jobs/recommended", getRecommendedJobs);
router.get("/jobs/:id",         getJobseekerJobById);

// Job application
router.post(
  "/jobs/:id/apply",
  upload.fields([{ name: "resume", maxCount: 1 }]),
  applyForJob,
);

// Applications tracking
router.get("/applications", getJobseekerApplications);
router.delete("/applications/:id", withdrawApplication);

// Notifications
router.get("/notifications", getNotifications);
router.post("/notifications/read-all", markAllNotificationsAsRead);
router.patch("/notifications/:id/read", markNotificationAsRead);

export default router;

