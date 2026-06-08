"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const publicController_1 = require("../controllers/publicController");
const router = (0, express_1.Router)();
router.get("/jobs", publicController_1.getPublicJobs);
router.get("/jobs/:id", publicController_1.getPublicJobById);
router.get("/courses", publicController_1.getPublicCourses);
router.get("/courses/:id", publicController_1.getPublicCourseById);
router.get("/certificates/:certificateNo", publicController_1.getPublicCertificate);
router.post("/contact", publicController_1.submitContactInquiry);
// Web Management public endpoints
router.get("/web-management/faqs", publicController_1.getPublicFAQs);
router.get("/web-management/testimonials", publicController_1.getPublicTestimonials);
router.get("/web-management/leadership", publicController_1.getPublicLeadership);
exports.default = router;
//# sourceMappingURL=publicRoutes.js.map