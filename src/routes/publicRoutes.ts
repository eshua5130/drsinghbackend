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
  getPublicCertificate,
  getPublicBlogs,
  getPublicBlogBySlug,
} from "../controllers/publicController";

const router = Router();

router.get("/jobs", getPublicJobs);
router.get("/jobs/:id", getPublicJobById);
router.get("/courses", getPublicCourses);
router.get("/courses/:id", getPublicCourseById);
router.get("/certificates/:certificateNo", getPublicCertificate);
router.post("/contact", submitContactInquiry);

// Web Management public endpoints
router.get("/web-management/faqs", getPublicFAQs);
router.get("/web-management/testimonials", getPublicTestimonials);
router.get("/web-management/leadership", getPublicLeadership);

router.get("/blogs", getPublicBlogs);
router.get("/blogs/:slug", getPublicBlogBySlug);

export default router;
