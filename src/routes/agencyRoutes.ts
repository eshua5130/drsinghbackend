import { Router } from "express";
import {
  getAgencyProfile,
  upsertAgencyProfile,
  getAgencyStats,
  getAgencyJobs,
  getAgencyJobById,
  createAgencyJob,
  updateAgencyJob,
  deleteAgencyJob,
  getAgencyJobApplications,
  updateAgencyApplicationStatus,
  sendAgencyMobileOtp,
  verifyAgencyMobileOtp,
  sendAgencyEmailOtp,
  verifyAgencyEmailOtp,
  getAgencyCandidates,
} from "../controllers/agency/agencyController";
import { protect, requireRole } from "../middleware/auth";

const router = Router();

router.use(protect, requireRole("agency"));

router.get("/candidates", getAgencyCandidates);
router.get("/profile", getAgencyProfile);
router.post("/profile", upsertAgencyProfile);
router.put("/profile", upsertAgencyProfile);

router.post("/profile/send-otp", sendAgencyMobileOtp);
router.post("/profile/verify-otp", verifyAgencyMobileOtp);
router.post("/profile/send-email-otp", sendAgencyEmailOtp);
router.post("/profile/verify-email-otp", verifyAgencyEmailOtp);

router.get("/stats", getAgencyStats);

router.get("/jobs", getAgencyJobs);
router.get("/jobs/:id", getAgencyJobById);
router.post("/jobs", createAgencyJob);
router.put("/jobs/:id", updateAgencyJob);
router.delete("/jobs/:id", deleteAgencyJob);
router.get("/jobs/:id/applications", getAgencyJobApplications);
router.patch("/jobs/:id/applications/:appId/status", updateAgencyApplicationStatus);

import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/jobseeker/notificationController";

router.get("/notifications", getNotifications);
router.post("/notifications/read-all", markAllNotificationsAsRead);
router.patch("/notifications/:id/read", markNotificationAsRead);

export default router;
