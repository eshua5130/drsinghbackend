import { Request, Response } from "express";
import path from "path";
import Job from "../models/Job";
import Course from "../models/Course";
import ContactInquiry from "../models/ContactInquiry";
import FAQ from "../models/FAQ";
import Testimonial from "../models/Testimonial";
import Leadership from "../models/Leadership";
import Certificate from "../models/Certificate";
import Blog from "../models/Blog";
import User from "../models/User";
import JobApplication from "../models/JobApplication";

// Seed default jobs if database is empty
const seedDefaultJobs = async () => {};

// Seed default courses if database is empty
const seedDefaultCourses = async () => {};

// ─── GET /api/public/jobs ──────────────────────────────────────────────────────
export const getPublicJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, category, jobType, isFeatured, page = "1", limit = "12" } = req.query as Record<string, string>;

    // Fetch active public jobs (case-insensitive Active status)
    const filter: Record<string, any> = { status: { $regex: /^active$/i } };

    if (category) {
      filter.category = category;
    }
    if (jobType) {
      filter.jobType = { $regex: new RegExp(`^${jobType}$`, "i") };
    }
    if (isFeatured === "true") {
      filter.isFeatured = true;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { skills: { $in: [new RegExp(search, "i")] } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      jobs: jobs.map(j => ({ ...j, _id: j._id.toString() })),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public jobs" });
  }
};

// ─── GET /api/public/jobs/:id ──────────────────────────────────────────────────
export const getPublicJobById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await Job.findOne({ _id: id, status: "Active" }).lean();
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found or is inactive" });
      return;
    }
    res.status(200).json({ success: true, job: { ...job, _id: job._id.toString() } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch job details" });
  }
};

// ─── GET /api/public/courses ───────────────────────────────────────────────────
export const getPublicCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, type, level, isFeatured, page = "1", limit = "12" } = req.query as Record<string, string>;

    const filter: Record<string, any> = { status: "Active" };

    if (type) {
      filter.type = type;
    }
    if (level) {
      filter.level = level;
    }
    if (isFeatured === "true") {
      filter.isFeatured = true;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { instructor: { $regex: search, $options: "i" } },
        { skills: { $in: [new RegExp(search, "i")] } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [courses, total] = await Promise.all([
      Course.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
      Course.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      courses: courses.map(c => ({ ...c, _id: c._id.toString() })),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public courses" });
  }
};

// ─── GET /api/public/courses/:id ───────────────────────────────────────────────
export const getPublicCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const course = await Course.findOne({ _id: id, status: "Active" }).lean();
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found or is inactive" });
      return;
    }

    // Try to get syllabus/modules for this course as well to enrich public view
    const mongoose = require("mongoose");
    const CourseModule = require("../models/CourseModule").default;
    const CourseLesson = require("../models/CourseLesson").default;

    const modules = await CourseModule.find({ courseId: new mongoose.Types.ObjectId(id) }).sort({ order: 1 }).lean();
    const moduleIds = modules.map((m: any) => m._id);
    const lessons = await CourseLesson.find({ moduleId: { $in: moduleIds } }).sort({ order: 1 }).lean();

    const modulesWithLessons = modules.map((mod: any) => ({
      ...mod,
      _id: mod._id.toString(),
      courseId: mod.courseId.toString(),
      lessons: lessons
        .filter((l: any) => l.moduleId.toString() === mod._id.toString())
        .map((l: any) => ({ ...l, _id: l._id.toString(), moduleId: l.moduleId.toString() }))
    }));

    res.status(200).json({
      success: true,
      course: { ...course, _id: course._id.toString() },
      modules: modulesWithLessons,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch course details" });
  }
};

// ─── POST /api/public/contact ──────────────────────────────────────────────────
export const submitContactInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      res.status(400).json({ success: false, message: "Missing required contact inquiry fields" });
      return;
    }

    const inquiry = await ContactInquiry.create({
      name,
      email,
      phone: phone || "",
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Your message has been received! We will contact you shortly.",
      inquiry: {
        _id: inquiry._id.toString(),
        name: inquiry.name,
        email: inquiry.email,
        createdAt: inquiry.createdAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to submit contact inquiry" });
  }
};

// Seed default FAQs if database is empty
const seedDefaultFAQs = async () => {};

// Seed default Testimonials if database is empty
const seedDefaultTestimonials = async () => {};

// Seed default Leadership if database is empty
const seedDefaultLeadership = async () => {};

// ─── GET /api/public/web-management/faqs ─────────────────────────────────────────
export const getPublicFAQs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { section } = req.query;
    const filter: Record<string, any> = { status: "Active" };
    if (section) filter.section = section;
    const faqs = await FAQ.find(filter).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, faqs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public FAQs" });
  }
};

// ─── GET /api/public/web-management/testimonials ──────────────────────────────────
export const getPublicTestimonials = async (req: Request, res: Response): Promise<void> => {
  try {
    const { section } = req.query;
    const filter: Record<string, any> = { status: "Active" };
    if (section) filter.section = section;
    const testimonials = await Testimonial.find(filter).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, testimonials });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public testimonials" });
  }
};

// ─── GET /api/public/web-management/leadership ────────────────────────────────────
export const getPublicLeadership = async (req: Request, res: Response): Promise<void> => {
  try {
    const leadership = await Leadership.find({ status: "Active" }).sort({ order: 1 }).lean();
    res.status(200).json({ success: true, leadership });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public leadership" });
  }
};

// ─── GET /api/public/certificates/:certificateNo ─────────────────────────────────
export const getPublicCertificate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { certificateNo } = req.params;
    const cert = await Certificate.findOne({ certificateNo })
      .populate("studentId", "name email")
      .populate("courseId", "title type instructor skills")
      .populate("enrollmentId", "enrolledDate updatedAt")
      .lean();

    if (!cert) {
      res.status(404).json({ success: false, message: "Certificate not found" });
      return;
    }

    const course = cert.courseId as any;

    res.status(200).json({
      success: true,
      certificate: {
        _id: cert._id.toString(),
        certificateNo: cert.certificateNo,
        courseId: course?._id?.toString() ?? "",
        courseName: course?.title ?? cert.courseName,
        courseType: course?.type ?? "Course",
        instructor: course?.instructor ?? "",
        skills: course?.skills ?? [],
        issuedAt: cert.issuedAt,
        validityDate: cert.validityDate,
        courseDirector: cert.courseDirector,
        score: cert.score,
        grade: cert.grade,
        studentName: cert.studentName,
        enrolledDate: (cert.enrollmentId as any)?.enrolledDate ?? cert.createdAt ?? cert.issuedAt,
        completedDate: (cert.enrollmentId as any)?.updatedAt ?? cert.issuedAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch certificate details" });
  }
};

// ─── GET /api/public/blogs ─────────────────────────────────────────────────────
export const getPublicBlogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const blogs = await Blog.find({ status: "Published" }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, blogs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch public blogs" });
  }
};

// ─── GET /api/public/blogs/:slug ───────────────────────────────────────────────
export const getPublicBlogBySlug = async (req: Request, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    const blog = await Blog.findOne({ slug, status: "Published" }).lean();
    
    if (!blog) {
      res.status(404).json({ success: false, message: "Blog not found" });
      return;
    }

    res.status(200).json({ success: true, blog });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch blog details" });
  }
};

// ─── GET /api/public/payment-info ──────────────────────────────────────────────
export const getPaymentInfo = async (req: Request, res: Response): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      upiId: "",
      upiName: ""
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch payment info" });
  }
};

export const getQRCodeImage = (req: Request, res: Response): void => {
  const imagePath = path.join(__dirname, "..", "..", "uploads", "axis_bank_qr.png");
  res.sendFile(imagePath);
};

// ---------------------------------------------------------------------------------------------------------------------
// GET /api/public/stats
// ---------------------------------------------------------------------------------------------------------------------
export const getPublicStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      activeJobs,
      jobSeekers,
      agencies,
      applications,
      courses
    ] = await Promise.all([
      Job.countDocuments({ status: { $regex: /^active$/i } }),
      User.countDocuments({ userType: "jobseeker", status: "active" }),
      User.countDocuments({ userType: "agency", status: "active" }),
      JobApplication.countDocuments(),
      Course.countDocuments({ status: { $regex: /^active$/i } })
    ]);

    res.status(200).json({
      success: true,
      stats: {
        activeJobs,
        jobSeekers,
        agencies,
        applications,
        courses,
      }
    });
  } catch (error: any) {
    console.error("Error fetching public stats:", error);
    res.status(500).json({ success: false, message: "Failed to fetch public stats" });
  }
};
