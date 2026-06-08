"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const skillController_1 = require("../controllers/skill/skillController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.protect, (0, auth_1.requireRole)("admin"));
const guard = (0, auth_1.requirePermission)("Skill Assessment");
router.get("/stats", guard, skillController_1.getSkillStats);
router.get("/", guard, skillController_1.getSkillTests);
// Assignments — MUST be before /:id to prevent "assignments" being captured as an ID param
router.post("/assign", guard, skillController_1.assignSkillTest);
router.get("/assignments", guard, skillController_1.getAssignedTests);
router.post("/assignments/:id/approve-retake", guard, skillController_1.approveRetake);
router.get("/:id", guard, skillController_1.getSkillTestById);
router.post("/", guard, skillController_1.createSkillTest);
router.put("/:id", guard, skillController_1.updateSkillTest);
router.delete("/:id", guard, skillController_1.deleteSkillTest);
// Questions
router.get("/:id/questions", guard, skillController_1.getTestQuestions);
router.post("/:id/questions", guard, skillController_1.addQuestion);
router.put("/questions/:questionId", guard, skillController_1.updateQuestion);
router.delete("/questions/:questionId", guard, skillController_1.deleteQuestion);
// Results
router.get("/:id/results", guard, skillController_1.getTestResults);
exports.default = router;
//# sourceMappingURL=skillRoutes.js.map