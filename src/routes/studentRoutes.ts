import { Router } from "express";
import { protect, requireRole } from "../middleware/auth";
import { 
  checkoutCourse, 
  getStudentCourses, 
  getStudentCourseById, 
  getStudentCourseContent, 
  getStudentEnrollments,
  completeStudentLesson,
  accessStudentLesson,
  getStudentActivities
} from "../controllers/studentController";
import { upload } from "../middleware/upload";

const router = Router();

// Both students and jobseekers are allowed to enroll/checkout courses
router.use(protect, requireRole("student", "jobseeker"));

router.get("/enrollments", getStudentEnrollments);
router.get("/activities", getStudentActivities);
router.get("/courses", getStudentCourses);
router.get("/courses/:id", getStudentCourseById);
router.get("/courses/:id/content", getStudentCourseContent);
router.post("/courses/:id/checkout", upload.fields([{ name: "receipt", maxCount: 1 }]), checkoutCourse);

router.post("/courses/:id/lessons/:lessonId/complete", completeStudentLesson);
router.post("/courses/:id/lessons/:lessonId/access", accessStudentLesson);

export default router;
