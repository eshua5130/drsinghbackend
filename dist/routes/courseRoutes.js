"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const courseController_1 = require("../controllers/course/courseController");
const auth_1 = require("../middleware/auth");
const upload_1 = require("../middleware/upload");
const router = (0, express_1.Router)();
router.use(auth_1.protect, (0, auth_1.requireRole)("admin"));
const guard = (0, auth_1.requirePermission)("Course Management");
// stats
router.get("/stats", guard, courseController_1.getCourseStats);
// waivers
router.get("/enrollments/waivers", auth_1.requireSuperAdmin, courseController_1.getCourseWaivers);
router.patch("/enrollments/:enrollmentId/waiver", auth_1.requireSuperAdmin, courseController_1.decideCourseWaiver);
// course CRUD
router.get("/", guard, courseController_1.getCourses);
router.post("/", guard, upload_1.upload.single("thumbnail"), courseController_1.createCourse);
router.put("/:id", guard, upload_1.upload.single("thumbnail"), courseController_1.updateCourse);
router.delete("/:id", guard, courseController_1.deleteCourse);
// enrollments & content
router.get("/:id/enrollments", guard, courseController_1.getEnrollments);
router.get("/:id/content", guard, courseController_1.getCourseContent);
// modules
router.post("/:id/modules", guard, courseController_1.createModule);
router.put("/:id/modules/:moduleId", guard, courseController_1.updateModule);
router.delete("/:id/modules/:moduleId", guard, courseController_1.deleteModule);
// lessons
router.put("/:id/modules/:moduleId/lessons/:lessonId", guard, upload_1.upload.single("file"), courseController_1.updateLesson);
router.delete("/:id/modules/:moduleId/lessons/:lessonId", guard, courseController_1.deleteLesson);
router.post("/:id/modules/:moduleId/lessons", guard, upload_1.upload.single("file"), courseController_1.createLesson);
exports.default = router;
//# sourceMappingURL=courseRoutes.js.map