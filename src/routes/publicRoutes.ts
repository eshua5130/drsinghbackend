import { Router } from "express";
import {
  getPublicJobs,
  getPublicJobById,
  getPublicCourses,
  getPublicCourseById,
  submitContactInquiry,
  getPublicFAQs,
  getPublicTestimonials,
  getPublicLeadership,
} from "../controllers/publicController";

const router = Router();

router.get("/jobs", getPublicJobs);
router.get("/jobs/:id", getPublicJobById);
router.get("/courses", getPublicCourses);
router.get("/courses/:id", getPublicCourseById);
router.post("/contact", submitContactInquiry);

// Web Management public endpoints
router.get("/web-management/faqs", getPublicFAQs);
router.get("/web-management/testimonials", getPublicTestimonials);
router.get("/web-management/leadership", getPublicLeadership);

export default router;
