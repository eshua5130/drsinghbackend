"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getQRCodeImage = exports.getPaymentInfo = exports.getPublicBlogBySlug = exports.getPublicBlogs = exports.getPublicCertificate = exports.getPublicLeadership = exports.getPublicTestimonials = exports.getPublicFAQs = exports.submitContactInquiry = exports.getPublicCourseById = exports.getPublicCourses = exports.getPublicJobById = exports.getPublicJobs = void 0;
const path_1 = __importDefault(require("path"));
const Job_1 = __importDefault(require("../models/Job"));
const Course_1 = __importDefault(require("../models/Course"));
const ContactInquiry_1 = __importDefault(require("../models/ContactInquiry"));
const FAQ_1 = __importDefault(require("../models/FAQ"));
const Testimonial_1 = __importDefault(require("../models/Testimonial"));
const Leadership_1 = __importDefault(require("../models/Leadership"));
const Certificate_1 = __importDefault(require("../models/Certificate"));
const Blog_1 = __importDefault(require("../models/Blog"));
// Seed default jobs if database is empty
const seedDefaultJobs = async () => { };
// Seed default courses if database is empty
const seedDefaultCourses = async () => { };
// ─── GET /api/public/jobs ──────────────────────────────────────────────────────
const getPublicJobs = async (req, res) => {
    try {
        const { search, category, jobType, isFeatured, page = "1", limit = "12" } = req.query;
        // Fetch active public jobs (case-insensitive Active status)
        const filter = { status: { $regex: /^active$/i } };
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
            Job_1.default.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
            Job_1.default.countDocuments(filter),
        ]);
        res.status(200).json({
            success: true,
            jobs: jobs.map(j => ({ ...j, _id: j._id.toString() })),
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public jobs" });
    }
};
exports.getPublicJobs = getPublicJobs;
// ─── GET /api/public/jobs/:id ──────────────────────────────────────────────────
const getPublicJobById = async (req, res) => {
    try {
        const { id } = req.params;
        const job = await Job_1.default.findOne({ _id: id, status: "Active" }).lean();
        if (!job) {
            res.status(404).json({ success: false, message: "Job not found or is inactive" });
            return;
        }
        res.status(200).json({ success: true, job: { ...job, _id: job._id.toString() } });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch job details" });
    }
};
exports.getPublicJobById = getPublicJobById;
// ─── GET /api/public/courses ───────────────────────────────────────────────────
const getPublicCourses = async (req, res) => {
    try {
        const { search, type, level, isFeatured, page = "1", limit = "12" } = req.query;
        const filter = { status: "Active" };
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
            Course_1.default.find(filter).sort("-createdAt").skip(skip).limit(limitNum).lean(),
            Course_1.default.countDocuments(filter),
        ]);
        res.status(200).json({
            success: true,
            courses: courses.map(c => ({ ...c, _id: c._id.toString() })),
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public courses" });
    }
};
exports.getPublicCourses = getPublicCourses;
// ─── GET /api/public/courses/:id ───────────────────────────────────────────────
const getPublicCourseById = async (req, res) => {
    try {
        const { id } = req.params;
        const course = await Course_1.default.findOne({ _id: id, status: "Active" }).lean();
        if (!course) {
            res.status(404).json({ success: false, message: "Course not found or is inactive" });
            return;
        }
        // Try to get syllabus/modules for this course as well to enrich public view
        const mongoose = require("mongoose");
        const CourseModule = require("../models/CourseModule").default;
        const CourseLesson = require("../models/CourseLesson").default;
        const modules = await CourseModule.find({ courseId: new mongoose.Types.ObjectId(id) }).sort({ order: 1 }).lean();
        const moduleIds = modules.map((m) => m._id);
        const lessons = await CourseLesson.find({ moduleId: { $in: moduleIds } }).sort({ order: 1 }).lean();
        const modulesWithLessons = modules.map((mod) => ({
            ...mod,
            _id: mod._id.toString(),
            courseId: mod.courseId.toString(),
            lessons: lessons
                .filter((l) => l.moduleId.toString() === mod._id.toString())
                .map((l) => ({ ...l, _id: l._id.toString(), moduleId: l.moduleId.toString() }))
        }));
        res.status(200).json({
            success: true,
            course: { ...course, _id: course._id.toString() },
            modules: modulesWithLessons,
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch course details" });
    }
};
exports.getPublicCourseById = getPublicCourseById;
// ─── POST /api/public/contact ──────────────────────────────────────────────────
const submitContactInquiry = async (req, res) => {
    try {
        const { name, email, phone, subject, message } = req.body;
        if (!name || !email || !subject || !message) {
            res.status(400).json({ success: false, message: "Missing required contact inquiry fields" });
            return;
        }
        const inquiry = await ContactInquiry_1.default.create({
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to submit contact inquiry" });
    }
};
exports.submitContactInquiry = submitContactInquiry;
// Seed default FAQs if database is empty
const seedDefaultFAQs = async () => { };
// Seed default Testimonials if database is empty
const seedDefaultTestimonials = async () => { };
// Seed default Leadership if database is empty
const seedDefaultLeadership = async () => { };
// ─── GET /api/public/web-management/faqs ─────────────────────────────────────────
const getPublicFAQs = async (req, res) => {
    try {
        const { section } = req.query;
        const filter = { status: "Active" };
        if (section)
            filter.section = section;
        const faqs = await FAQ_1.default.find(filter).sort({ order: 1 }).lean();
        res.status(200).json({ success: true, faqs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public FAQs" });
    }
};
exports.getPublicFAQs = getPublicFAQs;
// ─── GET /api/public/web-management/testimonials ──────────────────────────────────
const getPublicTestimonials = async (req, res) => {
    try {
        const { section } = req.query;
        const filter = { status: "Active" };
        if (section)
            filter.section = section;
        const testimonials = await Testimonial_1.default.find(filter).sort({ order: 1 }).lean();
        res.status(200).json({ success: true, testimonials });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public testimonials" });
    }
};
exports.getPublicTestimonials = getPublicTestimonials;
// ─── GET /api/public/web-management/leadership ────────────────────────────────────
const getPublicLeadership = async (req, res) => {
    try {
        const leadership = await Leadership_1.default.find({ status: "Active" }).sort({ order: 1 }).lean();
        res.status(200).json({ success: true, leadership });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public leadership" });
    }
};
exports.getPublicLeadership = getPublicLeadership;
// ─── GET /api/public/certificates/:certificateNo ─────────────────────────────────
const getPublicCertificate = async (req, res) => {
    try {
        const { certificateNo } = req.params;
        const cert = await Certificate_1.default.findOne({ certificateNo })
            .populate("studentId", "name email")
            .populate("courseId", "title type instructor skills")
            .populate("enrollmentId", "enrolledDate updatedAt")
            .lean();
        if (!cert) {
            res.status(404).json({ success: false, message: "Certificate not found" });
            return;
        }
        const course = cert.courseId;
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
                enrolledDate: cert.enrollmentId?.enrolledDate ?? cert.createdAt ?? cert.issuedAt,
                completedDate: cert.enrollmentId?.updatedAt ?? cert.issuedAt,
            },
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch certificate details" });
    }
};
exports.getPublicCertificate = getPublicCertificate;
// ─── GET /api/public/blogs ─────────────────────────────────────────────────────
const getPublicBlogs = async (req, res) => {
    try {
        const blogs = await Blog_1.default.find({ status: "Published" }).sort({ createdAt: -1 }).lean();
        res.status(200).json({ success: true, blogs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch public blogs" });
    }
};
exports.getPublicBlogs = getPublicBlogs;
// ─── GET /api/public/blogs/:slug ───────────────────────────────────────────────
const getPublicBlogBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const blog = await Blog_1.default.findOne({ slug, status: "Published" }).lean();
        if (!blog) {
            res.status(404).json({ success: false, message: "Blog not found" });
            return;
        }
        res.status(200).json({ success: true, blog });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch blog details" });
    }
};
exports.getPublicBlogBySlug = getPublicBlogBySlug;
// ─── GET /api/public/payment-info ──────────────────────────────────────────────
const getPaymentInfo = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            upiId: "",
            upiName: ""
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch payment info" });
    }
};
exports.getPaymentInfo = getPaymentInfo;
const getQRCodeImage = (req, res) => {
    const imagePath = path_1.default.join(__dirname, "..", "..", "uploads", "axis_bank_qr.png");
    res.sendFile(imagePath);
};
exports.getQRCodeImage = getQRCodeImage;
//# sourceMappingURL=publicController.js.map