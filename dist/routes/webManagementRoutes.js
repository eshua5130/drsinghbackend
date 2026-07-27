"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const webManagementController_1 = require("../controllers/admin/webManagementController");
const upload_1 = require("../middleware/upload");
const router = (0, express_1.Router)();
// FAQ routes
router.get("/faqs", webManagementController_1.getFAQs);
router.post("/faqs", webManagementController_1.createFAQ);
router.put("/faqs/:id", webManagementController_1.updateFAQ);
router.delete("/faqs/:id", webManagementController_1.deleteFAQ);
// Testimonial routes
router.get("/testimonials", webManagementController_1.getTestimonials);
router.post("/testimonials", upload_1.upload.single("image"), webManagementController_1.createTestimonial);
router.put("/testimonials/:id", upload_1.upload.single("image"), webManagementController_1.updateTestimonial);
router.delete("/testimonials/:id", webManagementController_1.deleteTestimonial);
// Leadership routes
router.get("/leadership", webManagementController_1.getLeadership);
router.post("/leadership", upload_1.upload.single("image"), webManagementController_1.createLeadership);
router.put("/leadership/:id", upload_1.upload.single("image"), webManagementController_1.updateLeadership);
router.delete("/leadership/:id", webManagementController_1.deleteLeadership);
// Enquiry routes
router.get("/enquiries", webManagementController_1.getEnquiries);
router.get("/enquiries/:id", webManagementController_1.getEnquiryById);
router.put("/enquiries/:id/read", webManagementController_1.markEnquiryAsRead);
router.delete("/enquiries/:id", webManagementController_1.deleteEnquiry);
// Blog routes
router.get("/blogs", webManagementController_1.getBlogs);
router.post("/blogs", upload_1.upload.single("image"), webManagementController_1.createBlog);
router.put("/blogs/:id", upload_1.upload.single("image"), webManagementController_1.updateBlog);
router.delete("/blogs/:id", webManagementController_1.deleteBlog);
exports.default = router;
//# sourceMappingURL=webManagementRoutes.js.map