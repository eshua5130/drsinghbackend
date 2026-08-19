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
  getPaymentInfo,
  getQRCodeImage,
  getPublicStats
} from "../controllers/publicController";
import { cacheResponse } from "../middleware/cacheMiddleware";

const router = Router();

router.get("/jobs", cacheResponse(30), getPublicJobs);
router.get("/jobs/:id", cacheResponse(30), getPublicJobById);
router.get("/courses", cacheResponse(30), getPublicCourses);
router.get("/courses/:id", cacheResponse(30), getPublicCourseById);
router.get("/certificates/:certificateNo", cacheResponse(30), getPublicCertificate);
router.post("/contact", submitContactInquiry);

// Web Management public endpoints
router.get("/web-management/faqs", cacheResponse(30), getPublicFAQs);
router.get("/web-management/testimonials", cacheResponse(30), getPublicTestimonials);
router.get("/web-management/leadership", cacheResponse(30), getPublicLeadership);

router.get("/blogs", cacheResponse(30), getPublicBlogs);
router.get("/blogs/:slug", cacheResponse(30), getPublicBlogBySlug);

router.get("/payment-info", cacheResponse(30), getPaymentInfo);
router.get("/qr-code", getQRCodeImage);

router.get("/stats", cacheResponse(30), getPublicStats);

export default router;
