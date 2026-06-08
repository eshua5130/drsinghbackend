"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobController_1 = require("../controllers/job/jobController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.protect, (0, auth_1.requireRole)("admin"));
const guard = (0, auth_1.requirePermission)("Job Management");
router.get("/stats", guard, jobController_1.getJobStats);
router.get("/", guard, jobController_1.getJobs);
router.post("/", guard, jobController_1.createJob);
router.put("/:id", guard, jobController_1.updateJob);
router.delete("/:id", guard, jobController_1.deleteJob);
router.patch("/:id/approve", guard, jobController_1.approveJob);
router.get("/:id/applications", guard, jobController_1.getApplications);
router.patch("/:id/applications/:appId/status", guard, jobController_1.updateApplicationStatus);
exports.default = router;
//# sourceMappingURL=jobRoutes.js.map