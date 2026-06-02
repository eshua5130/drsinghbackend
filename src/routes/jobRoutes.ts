import { Router } from "express";
import {
  getJobStats,
  getJobs,
  createJob,
  updateJob,
  deleteJob,
  getApplications,
  updateApplicationStatus,
  approveJob,
} from "../controllers/job/jobController";
import { protect, requireRole, requirePermission } from "../middleware/auth";

const router = Router();

router.use(protect, requireRole("admin"));

const guard = requirePermission("Job Management");

router.get("/stats",                               guard, getJobStats);
router.get("/",                                    guard, getJobs);
router.post("/",                                   guard, createJob);
router.put("/:id",                                 guard, updateJob);
router.delete("/:id",                              guard, deleteJob);
router.patch("/:id/approve",                       guard, approveJob);
router.get("/:id/applications",                    guard, getApplications);
router.patch("/:id/applications/:appId/status",    guard, updateApplicationStatus);

export default router;
