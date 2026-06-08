import { Router } from "express";
import { protect, requireRole, requireSuperAdmin } from "../middleware/auth";
import {
  // Agency
  createAgencyInternship,
  getAgencyInternships,
  getAgencyInternshipApplications,
  updateAgencyApplicationStatus,
  // Admin
  getAdminInternships,
  approveInternship,
  getAdminWaiverRequests,
  decideWaiverRequest,
  getAdminInternshipApplications,
  updateAdminApplicationStatus,
  // Student
  getStudentInternships,
  getStudentInternshipById,
  getStudentAppliedInternships,
  applyInternship,
  requestWaiver,
  checkoutInternship,
  // Shared
  updateInternship,
  deleteInternship,
} from "../controllers/internshipController";
import { upload } from "../middleware/upload";

const router = Router();

// Student routes
router.get("/student", protect, requireRole("student", "jobseeker"), getStudentInternships);
router.get("/student/applied", protect, requireRole("student", "jobseeker"), getStudentAppliedInternships);
router.get("/student/:id", protect, requireRole("student", "jobseeker"), getStudentInternshipById);
router.post("/student/:id/apply", protect, requireRole("student", "jobseeker"), upload.fields([{ name: "resume", maxCount: 1 }]), applyInternship);
router.post("/student/applications/:appId/waiver", protect, requireRole("student", "jobseeker"), requestWaiver);
router.post("/student/:id/checkout", protect, requireRole("student", "jobseeker"), upload.fields([{ name: "receipt", maxCount: 1 }]), checkoutInternship);

// Agency routes
router.get("/agency", protect, requireRole("agency"), getAgencyInternships);
router.post("/agency", protect, requireRole("agency"), createAgencyInternship);
router.get("/agency/applications/:internshipId", protect, requireRole("agency"), getAgencyInternshipApplications);
router.patch("/agency/applications/:appId/status", protect, requireRole("agency"), updateAgencyApplicationStatus);

// Admin routes
router.get("/admin", protect, requireRole("admin"), getAdminInternships);
router.patch("/admin/:id/approve", protect, requireRole("admin"), approveInternship);
router.get("/admin/waivers", protect, requireSuperAdmin, getAdminWaiverRequests);
router.post("/admin/waivers/:appId/decide", protect, requireSuperAdmin, decideWaiverRequest);
router.get("/admin/:id/applications", protect, requireRole("admin"), getAdminInternshipApplications);
router.patch("/admin/applications/:appId/status", protect, requireRole("admin"), updateAdminApplicationStatus);

// Shared PUT/DELETE routes
router.put("/:id", protect, requireRole("agency", "admin"), updateInternship);
router.delete("/:id", protect, requireRole("agency", "admin"), deleteInternship);

export default router;
