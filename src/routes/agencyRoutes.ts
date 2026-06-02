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
} from "../controllers/agency/agencyController";
import { protect, requireRole } from "../middleware/auth";

const router = Router();

router.use(protect, requireRole("agency"));

router.get("/profile", getAgencyProfile);
router.post("/profile", upsertAgencyProfile);
router.put("/profile", upsertAgencyProfile);

router.get("/stats", getAgencyStats);

router.get("/jobs", getAgencyJobs);
router.get("/jobs/:id", getAgencyJobById);
router.post("/jobs", createAgencyJob);
router.put("/jobs/:id", updateAgencyJob);
router.delete("/jobs/:id", deleteAgencyJob);
router.get("/jobs/:id/applications", getAgencyJobApplications);
router.patch("/jobs/:id/applications/:appId/status", updateAgencyApplicationStatus);

export default router;
