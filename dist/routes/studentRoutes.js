"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const studentController_1 = require("../controllers/studentController");
const upload_1 = require("../middleware/upload");
const router = (0, express_1.Router)();
// Students, jobseekers, and agencies are allowed to access learning modules (courses/workshops)
router.use(auth_1.protect, (0, auth_1.requireRole)("student", "jobseeker", "agency"));
router.get("/dashboard", studentController_1.getStudentDashboard);
router.get("/enrollments", studentController_1.getStudentEnrollments);
router.get("/activities", studentController_1.getStudentActivities);
router.get("/courses", studentController_1.getStudentCourses);
router.get("/courses/:id", studentController_1.getStudentCourseById);
router.get("/courses/:id/content", studentController_1.getStudentCourseContent);
router.post("/courses/:id/checkout", upload_1.upload.fields([{ name: "receipt", maxCount: 1 }]), studentController_1.checkoutCourse);
router.post("/courses/:id/waiver", studentController_1.requestCourseWaiver);
router.post("/courses/:id/rate", studentController_1.rateCourse);
router.post("/courses/:id/complete-workshop", studentController_1.completeWorkshop);
router.post("/courses/:id/lessons/:lessonId/complete", studentController_1.completeStudentLesson);
router.post("/courses/:id/lessons/:lessonId/access", studentController_1.accessStudentLesson);
// Assessment routes
router.get("/courses/:id/lessons/:lessonId/questions", studentController_1.getLessonQuestions);
router.post("/courses/:id/lessons/:lessonId/submit", studentController_1.submitAssessment);
// Skill Test routes
router.get("/assigned-tests", studentController_1.getStudentAssignedTests);
router.get("/assigned-tests/:id", studentController_1.getStudentAssignedTestById);
router.get("/assigned-tests/:id/questions", studentController_1.getStudentAssignedTestQuestions);
router.post("/assigned-tests/:id/submit", studentController_1.submitStudentAssignedTest);
router.post("/assigned-tests/:id/request-retake", studentController_1.requestRetake);
// Certificate routes
router.get("/certificates", studentController_1.getStudentCertificates);
exports.default = router;
//# sourceMappingURL=studentRoutes.js.map