"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const internshipController_1 = require("../controllers/internshipController");
const upload_1 = require("../middleware/upload");
const router = (0, express_1.Router)();
// Student routes
router.get("/student", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), internshipController_1.getStudentInternships);
router.get("/student/applied", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), internshipController_1.getStudentAppliedInternships);
router.get("/student/:id", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), internshipController_1.getStudentInternshipById);
router.post("/student/:id/apply", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), upload_1.upload.fields([{ name: "resume", maxCount: 1 }]), internshipController_1.applyInternship);
router.post("/student/applications/:appId/waiver", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), internshipController_1.requestWaiver);
router.post("/student/:id/checkout", auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker"), upload_1.upload.fields([{ name: "receipt", maxCount: 1 }]), internshipController_1.checkoutInternship);
// Agency routes
router.get("/agency", auth_1.protect, (0, auth_1.requireRole)("agency"), internshipController_1.getAgencyInternships);
router.post("/agency", auth_1.protect, (0, auth_1.requireRole)("agency"), internshipController_1.createAgencyInternship);
router.get("/agency/applications/:internshipId", auth_1.protect, (0, auth_1.requireRole)("agency"), internshipController_1.getAgencyInternshipApplications);
router.patch("/agency/applications/:appId/status", auth_1.protect, (0, auth_1.requireRole)("agency"), internshipController_1.updateAgencyApplicationStatus);
// Admin routes
router.get("/admin", auth_1.protect, (0, auth_1.requireRole)("admin"), internshipController_1.getAdminInternships);
router.patch("/admin/:id/approve", auth_1.protect, (0, auth_1.requireRole)("admin"), internshipController_1.approveInternship);
router.get("/admin/waivers", auth_1.protect, auth_1.requireSuperAdmin, internshipController_1.getAdminWaiverRequests);
router.post("/admin/waivers/:appId/decide", auth_1.protect, auth_1.requireSuperAdmin, internshipController_1.decideWaiverRequest);
router.get("/admin/:id/applications", auth_1.protect, (0, auth_1.requireRole)("admin"), internshipController_1.getAdminInternshipApplications);
router.patch("/admin/applications/:appId/status", auth_1.protect, (0, auth_1.requireRole)("admin"), internshipController_1.updateAdminApplicationStatus);
// Shared PUT/DELETE routes
router.put("/:id", auth_1.protect, (0, auth_1.requireRole)("agency", "admin"), internshipController_1.updateInternship);
router.delete("/:id", auth_1.protect, (0, auth_1.requireRole)("agency", "admin"), internshipController_1.deleteInternship);
exports.default = router;
//# sourceMappingURL=internshipRoutes.js.map