import { Router } from "express";
import {
  getCourseStats,
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getEnrollments,
  getCourseContent,
  createModule,
  updateModule,
  deleteModule,
  createLesson,
  updateLesson,
  deleteLesson,
  getCourseWaivers,
  decideCourseWaiver,
} from "../controllers/course/courseController";
import { protect, requireRole, requirePermission, requireSuperAdmin } from "../middleware/auth";
import { upload } from "../middleware/upload";

const router = Router();

router.use(protect, requireRole("admin"));

const guard = requirePermission("Course Management");

// stats
router.get("/stats", guard, getCourseStats);

// waivers
router.get("/enrollments/waivers", requireSuperAdmin, getCourseWaivers);
router.patch("/enrollments/:enrollmentId/waiver", requireSuperAdmin, decideCourseWaiver);

// course CRUD
router.get("/",    guard, getCourses);
router.post("/",   guard, upload.single("thumbnail"), createCourse);
router.put("/:id", guard, upload.single("thumbnail"), updateCourse);
router.delete("/:id", guard, deleteCourse);

// enrollments & content
router.get("/:id/enrollments", guard, getEnrollments);
router.get("/:id/content",     guard, getCourseContent);

// modules
router.post(  "/:id/modules",           guard, createModule);
router.put(   "/:id/modules/:moduleId", guard, updateModule);
router.delete("/:id/modules/:moduleId", guard, deleteModule);

// lessons
router.put(   "/:id/modules/:moduleId/lessons/:lessonId", guard, upload.single("file"), updateLesson);
router.delete("/:id/modules/:moduleId/lessons/:lessonId", guard, deleteLesson);
router.post(  "/:id/modules/:moduleId/lessons",           guard, upload.single("file"), createLesson);

export default router;
