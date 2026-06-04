import { Router } from "express";
import {
  getSkillStats,
  getSkillTests,
  getSkillTestById,
  createSkillTest,
  updateSkillTest,
  deleteSkillTest,
  getTestQuestions,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  getTestResults,
  assignSkillTest,
  getAssignedTests,
  approveRetake,
} from "../controllers/skill/skillController";
import { protect, requireRole, requirePermission } from "../middleware/auth";

const router = Router();

router.use(protect, requireRole("admin"));

const guard = requirePermission("Skill Assessment");

router.get("/stats", guard, getSkillStats);
router.get("/",      guard, getSkillTests);

// Assignments — MUST be before /:id to prevent "assignments" being captured as an ID param
router.post("/assign", guard, assignSkillTest);
router.get("/assignments", guard, getAssignedTests);
router.post("/assignments/:id/approve-retake", guard, approveRetake);

router.get("/:id",   guard, getSkillTestById);

router.post("/",     guard, createSkillTest);
router.put("/:id",   guard, updateSkillTest);
router.delete("/:id", guard, deleteSkillTest);

// Questions
router.get("/:id/questions",            guard, getTestQuestions);
router.post("/:id/questions",           guard, addQuestion);
router.put("/questions/:questionId",    guard, updateQuestion);
router.delete("/questions/:questionId", guard, deleteQuestion);

// Results
router.get("/:id/results", guard, getTestResults);

export default router;
