"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const publicController_1 = require("../controllers/publicController");
const cacheMiddleware_1 = require("../middleware/cacheMiddleware");
const router = (0, express_1.Router)();
router.get("/jobs", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicJobs);
router.get("/jobs/:id", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicJobById);
router.get("/courses", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicCourses);
router.get("/courses/:id", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicCourseById);
router.get("/certificates/:certificateNo", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicCertificate);
router.post("/contact", publicController_1.submitContactInquiry);
// Web Management public endpoints
router.get("/web-management/faqs", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicFAQs);
router.get("/web-management/testimonials", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicTestimonials);
router.get("/web-management/leadership", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicLeadership);
router.get("/blogs", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicBlogs);
router.get("/blogs/:slug", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPublicBlogBySlug);
router.get("/payment-info", (0, cacheMiddleware_1.cacheResponse)(30), publicController_1.getPaymentInfo);
router.get("/qr-code", publicController_1.getQRCodeImage);
exports.default = router;
//# sourceMappingURL=publicRoutes.js.map