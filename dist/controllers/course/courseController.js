"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decideCourseWaiver = exports.getCourseWaivers = exports.deleteLesson = exports.updateLesson = exports.createLesson = exports.deleteModule = exports.updateModule = exports.createModule = exports.getCourseContent = exports.getEnrollments = exports.deleteCourse = exports.updateCourse = exports.createCourse = exports.getCourses = exports.getCourseStats = void 0;
const Course_1 = __importDefault(require("../../models/Course"));
const CourseModule_1 = __importDefault(require("../../models/CourseModule"));
const CourseLesson_1 = __importDefault(require("../../models/CourseLesson"));
const Enrollment_1 = __importDefault(require("../../models/Enrollment"));
const s3_1 = require("../../utils/s3");
const courseAnnouncementQueue_1 = require("../../queues/courseAnnouncementQueue");
const serialize = (doc) => ({ ...doc, _id: doc._id.toString() });
// ─── Stats ────────────────────────────────────────────────────────────────────
const getCourseStats = async (_req, res) => {
    try {
        const [totalCourses, activeCourses, totalEnrollments, ratingResult] = await Promise.all([
            Course_1.default.countDocuments(),
            Course_1.default.countDocuments({ status: "Active" }),
            Enrollment_1.default.countDocuments(),
            Course_1.default.aggregate([
                { $match: { rating: { $gt: 0 } } },
                { $group: { _id: null, avg: { $avg: "$rating" } } },
            ]),
        ]);
        const avgRating = ratingResult[0]?.avg
            ? parseFloat(ratingResult[0].avg.toFixed(1))
            : 0;
        res.json({ success: true, stats: { totalCourses, activeCourses, totalEnrollments, avgRating } });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch course stats" });
    }
};
exports.getCourseStats = getCourseStats;
// ─── Course CRUD ──────────────────────────────────────────────────────────────
const getCourses = async (req, res) => {
    try {
        const { search, type, level, status, page = "1", limit = "10", sort = "-createdAt", } = req.query;
        const filter = {};
        if (type)
            filter.type = type;
        if (level)
            filter.level = level;
        if (status)
            filter.status = status;
        if (req.query.isFeatured)
            filter.isFeatured = req.query.isFeatured === "true";
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { provider: { $regex: search, $options: "i" } },
                { instructor: { $regex: search, $options: "i" } },
            ];
        }
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;
        const [courses, total] = await Promise.all([
            Course_1.default.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
            Course_1.default.countDocuments(filter),
        ]);
        res.json({
            success: true,
            courses: courses.map(serialize),
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch courses" });
    }
};
exports.getCourses = getCourses;
const createCourse = async (req, res) => {
    try {
        const { title, category, provider, instructor, type, level, duration, maxStudents, description, status, certificate, price, originalPrice, discount, discountValidTill, startDate, endDate, mode, link, whatYoullLearn, requirements, skills, isFeatured } = req.body;
        if (!title || !provider || !instructor || !type || !level || !duration || !maxStudents || price === undefined) {
            console.log("Create course missing fields:", { title, provider, instructor, type, level, duration, maxStudents, price });
            res.status(400).json({ success: false, message: "Required fields missing" });
            return;
        }
        let thumbnailUrl = "";
        if (req.file) {
            thumbnailUrl = await (0, s3_1.uploadToR2)(req.file, "course-thumbnails");
        }
        const parseArray = (val) => {
            if (!val)
                return [];
            if (Array.isArray(val))
                return val;
            try {
                const parsed = JSON.parse(val);
                if (Array.isArray(parsed))
                    return parsed;
            }
            catch { }
            if (typeof val === "string") {
                return val.split(",").map((s) => s.trim()).filter(Boolean);
            }
            return [];
        };
        const course = await Course_1.default.create({
            title, category: category || "General", provider, instructor, type, level, duration,
            maxStudents: Number(maxStudents),
            description: description || "",
            status: status || "Active",
            certificate: !!certificate,
            thumbnail: thumbnailUrl,
            price: Number(price),
            originalPrice: originalPrice ? Number(originalPrice) : 0,
            discount: discount ? Number(discount) : 0,
            discountValidTill: discountValidTill ? new Date(discountValidTill) : undefined,
            startDate: startDate ? new Date(startDate) : undefined,
            endDate: endDate ? new Date(endDate) : undefined,
            mode: mode || "Online",
            link: link || "",
            whatYoullLearn: parseArray(whatYoullLearn),
            requirements: parseArray(requirements),
            skills: parseArray(skills),
            isFeatured: !!isFeatured,
        });
        res.status(201).json({ success: true, message: "Course created successfully", course: serialize(course.toObject()) });
        // Fire-and-forget: enqueue announcement email to all users (processed in background, non-blocking)
        (0, courseAnnouncementQueue_1.enqueueCourseAnnouncement)({
            courseId: course._id.toString(),
            title: course.title,
            duration: course.duration,
            category: course.category,
            type: course.type,
            discount: course.discount,
            discountValidTill: course.discountValidTill?.toISOString(),
            startDate: course.startDate?.toISOString(),
            endDate: course.endDate?.toISOString(),
        }).catch((err) => {
            console.error("[CourseAnnouncement] Failed to enqueue email job:", err.message);
        });
    }
    catch (error) {
        console.error("Create course error:", error);
        res.status(500).json({ success: false, message: "Failed to create course", error: error?.message || String(error) });
    }
};
exports.createCourse = createCourse;
const updateCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = { ...req.body };
        if (updates.maxStudents)
            updates.maxStudents = Number(updates.maxStudents);
        if (updates.price !== undefined)
            updates.price = Number(updates.price);
        if (updates.originalPrice !== undefined)
            updates.originalPrice = Number(updates.originalPrice);
        if (updates.discount !== undefined)
            updates.discount = Number(updates.discount);
        const parseArray = (val) => {
            if (!val)
                return [];
            if (Array.isArray(val))
                return val;
            try {
                const parsed = JSON.parse(val);
                if (Array.isArray(parsed))
                    return parsed;
            }
            catch { }
            if (typeof val === "string") {
                return val.split(",").map((s) => s.trim()).filter(Boolean);
            }
            return [];
        };
        if (updates.whatYoullLearn !== undefined)
            updates.whatYoullLearn = parseArray(updates.whatYoullLearn);
        if (updates.requirements !== undefined)
            updates.requirements = parseArray(updates.requirements);
        if (updates.skills !== undefined)
            updates.skills = parseArray(updates.skills);
        if (req.file) {
            updates.thumbnail = await (0, s3_1.uploadToR2)(req.file, "course-thumbnails");
        }
        const course = await Course_1.default.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
        if (!course) {
            res.status(404).json({ success: false, message: "Course not found" });
            return;
        }
        res.json({ success: true, message: "Course updated successfully", course: serialize(course) });
    }
    catch (error) {
        console.error("Update course error:", error);
        res.status(500).json({ success: false, message: "Failed to update course" });
    }
};
exports.updateCourse = updateCourse;
const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const course = await Course_1.default.findByIdAndDelete(id);
        if (!course) {
            res.status(404).json({ success: false, message: "Course not found" });
            return;
        }
        await Promise.all([
            CourseModule_1.default.deleteMany({ courseId: id }),
            CourseLesson_1.default.deleteMany({ courseId: id }),
            Enrollment_1.default.deleteMany({ courseId: id }),
        ]);
        res.json({ success: true, message: "Course deleted successfully" });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to delete course" });
    }
};
exports.deleteCourse = deleteCourse;
// ─── Enrollments ──────────────────────────────────────────────────────────────
const getEnrollments = async (req, res) => {
    try {
        const { id } = req.params;
        const course = await Course_1.default.findById(id).lean();
        if (!course) {
            res.status(404).json({ success: false, message: "Course not found" });
            return;
        }
        const enrollments = await Enrollment_1.default.find({ courseId: id })
            .populate("studentId", "name email")
            .sort("-enrolledDate")
            .lean();
        res.json({
            success: true,
            course: serialize(course),
            enrollments: enrollments.map((e) => ({
                _id: e._id.toString(),
                courseId: e.courseId.toString(),
                studentId: e.studentId?._id?.toString() ?? "",
                studentName: e.studentId?.name ?? "",
                studentEmail: e.studentId?.email ?? "",
                enrolledDate: e.enrolledDate,
                progress: e.progress,
                status: e.status,
            })),
            total: enrollments.length,
        });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch enrollments" });
    }
};
exports.getEnrollments = getEnrollments;
// ─── Course Content ───────────────────────────────────────────────────────────
const getCourseContent = async (req, res) => {
    try {
        const { id } = req.params;
        const [modules, lessons] = await Promise.all([
            CourseModule_1.default.find({ courseId: id }).sort("order").lean(),
            CourseLesson_1.default.find({ courseId: id }).lean(),
        ]);
        const moduleMap = {};
        lessons.forEach((l) => {
            const mid = l.moduleId.toString();
            if (!moduleMap[mid])
                moduleMap[mid] = [];
            moduleMap[mid].push({ ...l, _id: l._id.toString(), moduleId: mid, courseId: l.courseId.toString() });
        });
        const result = modules.map((m) => ({
            ...m,
            _id: m._id.toString(),
            courseId: m.courseId.toString(),
            lessons: moduleMap[m._id.toString()] ?? [],
        }));
        res.json({ success: true, modules: result });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to fetch course content" });
    }
};
exports.getCourseContent = getCourseContent;
// ─── Modules ──────────────────────────────────────────────────────────────────
const createModule = async (req, res) => {
    try {
        const { id: courseId } = req.params;
        const { title, description, duration, order } = req.body;
        if (!title) {
            res.status(400).json({ success: false, message: "Title is required" });
            return;
        }
        const nextOrder = order
            ? Number(order)
            : (await CourseModule_1.default.countDocuments({ courseId })) + 1;
        const mod = await CourseModule_1.default.create({ courseId, title, description: description || "", duration: duration || "", order: nextOrder });
        res.status(201).json({ success: true, message: "Module created", module: serialize(mod.toObject()) });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to create module" });
    }
};
exports.createModule = createModule;
const updateModule = async (req, res) => {
    try {
        const { moduleId } = req.params;
        const mod = await CourseModule_1.default.findByIdAndUpdate(moduleId, req.body, { new: true, runValidators: true }).lean();
        if (!mod) {
            res.status(404).json({ success: false, message: "Module not found" });
            return;
        }
        res.json({ success: true, message: "Module updated", module: serialize(mod) });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to update module" });
    }
};
exports.updateModule = updateModule;
const deleteModule = async (req, res) => {
    try {
        const { id: courseId, moduleId } = req.params;
        const mod = await CourseModule_1.default.findByIdAndDelete(moduleId);
        if (!mod) {
            res.status(404).json({ success: false, message: "Module not found" });
            return;
        }
        await CourseLesson_1.default.deleteMany({ courseId, moduleId });
        res.json({ success: true, message: "Module deleted" });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to delete module" });
    }
};
exports.deleteModule = deleteModule;
// ─── Lessons ──────────────────────────────────────────────────────────────────
const createLesson = async (req, res) => {
    try {
        const { id: courseId, moduleId } = req.params;
        const { title, type, duration, url, resourceType, passingScore, description } = req.body;
        if (!title || !type) {
            res.status(400).json({ success: false, message: "Title and type are required" });
            return;
        }
        let fileUrl = url || "";
        if (req.file) {
            fileUrl = await (0, s3_1.uploadToR2)(req.file, "course-lessons");
        }
        const lesson = await CourseLesson_1.default.create({
            courseId, moduleId, title, type,
            duration: duration || "",
            url: fileUrl,
            resourceType: resourceType || "",
            passingScore: passingScore || "",
            description: description || "",
        });
        res.status(201).json({ success: true, message: "Lesson created", lesson: serialize(lesson.toObject()) });
    }
    catch (error) {
        console.error("Create lesson error:", error);
        res.status(500).json({ success: false, message: "Failed to create lesson" });
    }
};
exports.createLesson = createLesson;
const updateLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const updates = { ...req.body };
        if (req.file) {
            updates.url = await (0, s3_1.uploadToR2)(req.file, "course-lessons");
        }
        const lesson = await CourseLesson_1.default.findByIdAndUpdate(lessonId, updates, { new: true, runValidators: true }).lean();
        if (!lesson) {
            res.status(404).json({ success: false, message: "Lesson not found" });
            return;
        }
        res.json({ success: true, message: "Lesson updated", lesson: serialize(lesson) });
    }
    catch (error) {
        console.error("Update lesson error:", error);
        res.status(500).json({ success: false, message: "Failed to update lesson" });
    }
};
exports.updateLesson = updateLesson;
const deleteLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const lesson = await CourseLesson_1.default.findByIdAndDelete(lessonId);
        if (!lesson) {
            res.status(404).json({ success: false, message: "Lesson not found" });
            return;
        }
        res.json({ success: true, message: "Lesson deleted" });
    }
    catch {
        res.status(500).json({ success: false, message: "Failed to delete lesson" });
    }
};
exports.deleteLesson = deleteLesson;
// ─── Course/Workshop Waivers (Admin) ──────────────────────────────────────────
const getCourseWaivers = async (_req, res) => {
    try {
        const waivers = await Enrollment_1.default.find({ "waiverRequest.requested": true })
            .populate({
            path: "courseId",
            match: { type: "Workshop" },
            select: "title price type"
        })
            .populate("studentId", "name email phone")
            .sort("-updatedAt")
            .lean();
        const filteredWaivers = waivers.filter((w) => w.courseId !== null && w.courseId !== undefined);
        res.json({
            success: true,
            waivers: filteredWaivers.map((w) => ({
                ...w,
                _id: w._id.toString(),
                student: w.studentId,
                course: w.courseId,
            })),
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch course waiver requests",
        });
    }
};
exports.getCourseWaivers = getCourseWaivers;
const decideCourseWaiver = async (req, res) => {
    try {
        const { enrollmentId } = req.params;
        const { action, reducedFee, adminComments } = req.body;
        if (!action || (action !== "approve" && action !== "reject")) {
            res.status(400).json({ success: false, message: "Invalid action. Must be approve or reject." });
            return;
        }
        const enrollment = await Enrollment_1.default.findById(enrollmentId);
        if (!enrollment) {
            res.status(404).json({ success: false, message: "Enrollment record not found" });
            return;
        }
        if (!enrollment.waiverRequest || !enrollment.waiverRequest.requested) {
            res.status(400).json({ success: false, message: "No waiver has been requested for this enrollment" });
            return;
        }
        const CourseModel = require("../../models/Course").default;
        const course = await CourseModel.findById(enrollment.courseId);
        if (action === "approve") {
            const reduction = Number(reducedFee) || 0;
            enrollment.waiverRequest.status = "Approved";
            enrollment.waiverRequest.reducedFee = reduction;
            enrollment.waiverRequest.reviewedAt = new Date();
            enrollment.waiverRequest.adminComments = adminComments || "";
            enrollment.finalPrice = reduction;
            if (reduction === 0) {
                enrollment.status = "On Track";
                if (course) {
                    course.enrolled = (course.enrolled || 0) + 1;
                    await course.save();
                }
            }
            else {
                enrollment.status = "Pending Payment";
            }
        }
        else {
            enrollment.waiverRequest.status = "Rejected";
            enrollment.waiverRequest.reviewedAt = new Date();
            enrollment.waiverRequest.adminComments = adminComments || "";
            enrollment.finalPrice = enrollment.originalPrice || (course ? (course.price * 1.18) : 0);
            enrollment.status = "Pending Payment";
        }
        await enrollment.save();
        // Log student activity
        try {
            const StudentActivity = require("../../models/StudentActivity").default;
            await StudentActivity.create({
                studentId: enrollment.studentId,
                text: `Admin ${action === "approve" ? "approved" : "rejected"} fee waiver request for ${course ? course.title : "course"}.`,
            });
        }
        catch (e) {
            console.error("Failed to log activity:", e);
        }
        res.json({
            success: true,
            message: `Waiver request successfully ${action === "approve" ? "approved" : "rejected"}.`,
            enrollment,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to process waiver decision",
        });
    }
};
exports.decideCourseWaiver = decideCourseWaiver;
//# sourceMappingURL=courseController.js.map