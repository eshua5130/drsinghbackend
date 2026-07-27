import { Router } from "express";
import { protect, requireRole } from "../middleware/auth";
import { 
  checkoutCourse, 
  getStudentCourses, 
  getStudentCourseById, 
  getStudentCourseContent, 
  getStudentEnrollments,
  completeStudentLesson,
  completeWorkshop,
  accessStudentLesson,
  getStudentActivities,
  getLessonQuestions,
  submitAssessment,
  getStudentAssignedTests,
  getStudentAssignedTestById,
  getStudentAssignedTestQuestions,
  submitStudentAssignedTest,
  requestRetake,
  getStudentCertificates,
  getStudentDashboard,
  rateCourse,
  requestCourseWaiver,
} from "../controllers/studentController";
import { upload } from "../middleware/upload";

const router = Router();

// Students, jobseekers, and agencies are allowed to access learning modules (courses/workshops)
router.use(protect, requireRole("student", "jobseeker", "agency"));

router.get("/dashboard", getStudentDashboard);
router.get("/enrollments", getStudentEnrollments);
router.get("/activities", getStudentActivities);
router.get("/courses", getStudentCourses);
router.get("/courses/:id", getStudentCourseById);
router.get("/courses/:id/content", getStudentCourseContent);
router.post("/courses/:id/checkout", upload.fields([{ name: "receipt", maxCount: 1 }]), checkoutCourse);
router.post("/courses/:id/waiver", requestCourseWaiver);
router.post("/courses/:id/rate", rateCourse);

router.post("/courses/:id/complete-workshop", completeWorkshop);
router.post("/courses/:id/lessons/:lessonId/complete", completeStudentLesson);
router.post("/courses/:id/lessons/:lessonId/access", accessStudentLesson);

// Assessment routes
router.get("/courses/:id/lessons/:lessonId/questions", getLessonQuestions);
router.post("/courses/:id/lessons/:lessonId/submit", submitAssessment);

// Skill Test routes
router.get("/assigned-tests", getStudentAssignedTests);
router.get("/assigned-tests/:id", getStudentAssignedTestById);
router.get("/assigned-tests/:id/questions", getStudentAssignedTestQuestions);
router.post("/assigned-tests/:id/submit", submitStudentAssignedTest);
router.post("/assigned-tests/:id/request-retake", requestRetake);

// Certificate routes
router.get("/certificates", getStudentCertificates);

export default router;

