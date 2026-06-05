import { Router } from "express";
import {
  getCategories,
  getSkillsByCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController";
import { protect, requireRole } from "../middleware/auth";

const router = Router();

// Public: get categories
router.get("/", getCategories);
router.get("/skills-by-category", getSkillsByCategory);

// Admin: manage categories
router.post("/admin", protect, requireRole("admin"), createCategory);
router.put("/admin/:id", protect, requireRole("admin"), updateCategory);
router.delete("/admin/:id", protect, requireRole("admin"), deleteCategory);

export default router;
