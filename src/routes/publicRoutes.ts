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
  getPaymentInfo
} from "../controllers/publicController";
import { cacheResponse } from "../middleware/cacheMiddleware";

const router = Router();

router.get("/jobs", cacheResponse(300), getPublicJobs);
router.get("/jobs/:id", cacheResponse(300), getPublicJobById);
router.get("/courses", cacheResponse(300), getPublicCourses);
router.get("/courses/:id", cacheResponse(300), getPublicCourseById);
router.get("/certificates/:certificateNo", cacheResponse(300), getPublicCertificate);
router.post("/contact", submitContactInquiry);

// Web Management public endpoints
router.get("/web-management/faqs", cacheResponse(600), getPublicFAQs);
router.get("/web-management/testimonials", cacheResponse(600), getPublicTestimonials);
router.get("/web-management/leadership", cacheResponse(600), getPublicLeadership);

router.get("/blogs", cacheResponse(300), getPublicBlogs);
router.get("/blogs/:slug", cacheResponse(300), getPublicBlogBySlug);

router.get("/payment-info", cacheResponse(3600), getPaymentInfo);

export default router;
