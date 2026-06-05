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

export default router;
