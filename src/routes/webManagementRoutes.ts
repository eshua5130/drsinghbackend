import { Router } from "express";
import {
  getFAQs,
  createFAQ,
  updateFAQ,
  deleteFAQ,
  getTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  getLeadership,
  createLeadership,
  updateLeadership,
  deleteLeadership,
  getEnquiries,
  getEnquiryById,
  markEnquiryAsRead,
  deleteEnquiry,
  getBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
} from "../controllers/admin/webManagementController";
import { upload } from "../middleware/upload";

const router = Router();

// FAQ routes
router.get("/faqs", getFAQs);
router.post("/faqs", createFAQ);
router.put("/faqs/:id", updateFAQ);
router.delete("/faqs/:id", deleteFAQ);

// Testimonial routes
router.get("/testimonials", getTestimonials);
router.post("/testimonials", upload.single("image"), createTestimonial);
router.put("/testimonials/:id", upload.single("image"), updateTestimonial);
router.delete("/testimonials/:id", deleteTestimonial);

// Leadership routes
router.get("/leadership", getLeadership);
router.post("/leadership", upload.single("image"), createLeadership);
router.put("/leadership/:id", upload.single("image"), updateLeadership);
router.delete("/leadership/:id", deleteLeadership);

// Enquiry routes
router.get("/enquiries", getEnquiries);
router.get("/enquiries/:id", getEnquiryById);
router.put("/enquiries/:id/read", markEnquiryAsRead);
router.delete("/enquiries/:id", deleteEnquiry);

// Blog routes
router.get("/blogs", getBlogs);
router.post("/blogs", upload.single("image"), createBlog);
router.put("/blogs/:id", upload.single("image"), updateBlog);
router.delete("/blogs/:id", deleteBlog);

export default router;
