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
} from "../controllers/skill/skillController";
import { protect, requireRole, requirePermission } from "../middleware/auth";

const router = Router();

router.use(protect, requireRole("admin"));

const guard = requirePermission("Skill Assessment");

router.get("/stats", guard, getSkillStats);
router.get("/",      guard, getSkillTests);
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
