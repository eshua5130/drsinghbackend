import { Response as ExpressResponse } from "express";
import Course from "../../models/Course";
import CourseModule from "../../models/CourseModule";
import CourseLesson from "../../models/CourseLesson";
import Enrollment from "../../models/Enrollment";
import { AuthRequest } from "../../types";
import { uploadToR2 } from "../../utils/s3";
import { enqueueCourseAnnouncement } from "../../queues/courseAnnouncementQueue";


const serialize = (doc: any) => ({ ...doc, _id: doc._id.toString() });

// ─── Stats ────────────────────────────────────────────────────────────────────

export const getCourseStats = async (_req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const [totalCourses, activeCourses, totalEnrollments, ratingResult] = await Promise.all([
      Course.countDocuments(),
      Course.countDocuments({ status: "Active" }),
      Enrollment.countDocuments(),
      Course.aggregate([
        { $match: { rating: { $gt: 0 } } },
        { $group: { _id: null, avg: { $avg: "$rating" } } },
      ]),
    ]);

    const avgRating = ratingResult[0]?.avg
      ? parseFloat(ratingResult[0].avg.toFixed(1))
      : 0;

    res.json({ success: true, stats: { totalCourses, activeCourses, totalEnrollments, avgRating } });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch course stats" });
  }
};

// ─── Course CRUD ──────────────────────────────────────────────────────────────

export const getCourses = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const {
      search, type, level, status,
      page = "1", limit = "10", sort = "-createdAt",
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};
    if (type)   filter.type   = type;
    if (level)  filter.level  = level;
    if (status) filter.status = status;
    if (req.query.isFeatured) filter.isFeatured = req.query.isFeatured === "true";
    if (search) {
      filter.$or = [
        { title:      { $regex: search, $options: "i" } },
        { provider:   { $regex: search, $options: "i" } },
        { instructor: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    const [courses, total] = await Promise.all([
      Course.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Course.countDocuments(filter),
    ]);

    res.json({
      success: true,
      courses: courses.map(serialize),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch courses" });
  }
};

export const createCourse = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { title, category, provider, instructor, type, level, duration, maxStudents, description, status, certificate, price, originalPrice, discount, discountValidTill, startDate, endDate, mode, link, whatYoullLearn, requirements, skills, isFeatured } = req.body;

    if (!title || !provider || !instructor || !type || !level || !duration || !maxStudents || price === undefined) {
      console.log("Create course missing fields:", { title, provider, instructor, type, level, duration, maxStudents, price });
      res.status(400).json({ success: false, message: "Required fields missing" });
      return;
    }

    let thumbnailUrl = "";
    if (req.file) {
      thumbnailUrl = await uploadToR2(req.file, "course-thumbnails");
    }

    const parseArray = (val: any) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
      if (typeof val === "string") {
        return val.split(",").map((s: string) => s.trim()).filter(Boolean);
      }
      return [];
    };

    const course = await Course.create({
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
    enqueueCourseAnnouncement({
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
  } catch (error: any) {
    console.error("Create course error:", error);
    res.status(500).json({ success: false, message: "Failed to create course", error: error?.message || String(error) });
  }
};

export const updateCourse = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.maxStudents) updates.maxStudents = Number(updates.maxStudents);
    if (updates.price !== undefined) updates.price = Number(updates.price);
    if (updates.originalPrice !== undefined) updates.originalPrice = Number(updates.originalPrice);
    if (updates.discount !== undefined) updates.discount = Number(updates.discount);

    const parseArray = (val: any) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
      if (typeof val === "string") {
        return val.split(",").map((s: string) => s.trim()).filter(Boolean);
      }
      return [];
    };

    if (updates.whatYoullLearn !== undefined) updates.whatYoullLearn = parseArray(updates.whatYoullLearn);
    if (updates.requirements !== undefined) updates.requirements = parseArray(updates.requirements);
    if (updates.skills !== undefined) updates.skills = parseArray(updates.skills);

    if (req.file) {
      updates.thumbnail = await uploadToR2(req.file, "course-thumbnails");
    }

    const course = await Course.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!course) { res.status(404).json({ success: false, message: "Course not found" }); return; }

    res.json({ success: true, message: "Course updated successfully", course: serialize(course) });
  } catch (error: any) {
    console.error("Update course error:", error);
    res.status(500).json({ success: false, message: "Failed to update course" });
  }
};


export const deleteCourse = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const course = await Course.findByIdAndDelete(id);
    if (!course) { res.status(404).json({ success: false, message: "Course not found" }); return; }

    await Promise.all([
      CourseModule.deleteMany({ courseId: id }),
      CourseLesson.deleteMany({ courseId: id }),
      Enrollment.deleteMany({ courseId: id }),
    ]);

    res.json({ success: true, message: "Course deleted successfully" });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete course" });
  }
};

// ─── Enrollments ──────────────────────────────────────────────────────────────

export const getEnrollments = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id).lean();
    if (!course) { res.status(404).json({ success: false, message: "Course not found" }); return; }

    const enrollments = await Enrollment.find({ courseId: id })
      .populate("studentId", "name email")
      .sort("-enrolledDate")
      .lean();

    res.json({
      success: true,
      course: serialize(course),
      enrollments: enrollments.map((e) => ({
        _id: e._id.toString(),
        courseId: e.courseId.toString(),
        studentId: (e.studentId as any)?._id?.toString() ?? "",
        studentName: (e.studentId as any)?.name ?? "",
        studentEmail: (e.studentId as any)?.email ?? "",
        enrolledDate: e.enrolledDate,
        progress: e.progress,
        status: e.status,
      })),
      total: enrollments.length,
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch enrollments" });
  }
};

// ─── Course Content ───────────────────────────────────────────────────────────

export const getCourseContent = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;

    const [modules, lessons] = await Promise.all([
      CourseModule.find({ courseId: id }).sort("order").lean(),
      CourseLesson.find({ courseId: id }).lean(),
    ]);

    const moduleMap: Record<string, any[]> = {};
    lessons.forEach((l) => {
      const mid = l.moduleId.toString();
      if (!moduleMap[mid]) moduleMap[mid] = [];
      moduleMap[mid].push({ ...l, _id: l._id.toString(), moduleId: mid, courseId: l.courseId.toString() });
    });

    const result = modules.map((m) => ({
      ...m,
      _id: m._id.toString(),
      courseId: m.courseId.toString(),
      lessons: moduleMap[m._id.toString()] ?? [],
    }));

    res.json({ success: true, modules: result });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch course content" });
  }
};

// ─── Modules ──────────────────────────────────────────────────────────────────

export const createModule = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id: courseId } = req.params;
    const { title, description, duration, order } = req.body;

    if (!title) { res.status(400).json({ success: false, message: "Title is required" }); return; }

    const nextOrder = order
      ? Number(order)
      : (await CourseModule.countDocuments({ courseId })) + 1;

    const mod = await CourseModule.create({ courseId, title, description: description || "", duration: duration || "", order: nextOrder });

    res.status(201).json({ success: true, message: "Module created", module: serialize(mod.toObject()) });
  } catch {
    res.status(500).json({ success: false, message: "Failed to create module" });
  }
};

export const updateModule = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { moduleId } = req.params;
    const mod = await CourseModule.findByIdAndUpdate(moduleId, req.body, { new: true, runValidators: true }).lean();
    if (!mod) { res.status(404).json({ success: false, message: "Module not found" }); return; }

    res.json({ success: true, message: "Module updated", module: serialize(mod) });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update module" });
  }
};

export const deleteModule = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id: courseId, moduleId } = req.params;
    const mod = await CourseModule.findByIdAndDelete(moduleId);
    if (!mod) { res.status(404).json({ success: false, message: "Module not found" }); return; }

    await CourseLesson.deleteMany({ courseId, moduleId });

    res.json({ success: true, message: "Module deleted" });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete module" });
  }
};

// ─── Lessons ──────────────────────────────────────────────────────────────────

export const createLesson = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id: courseId, moduleId } = req.params;
    const { title, type, duration, url, resourceType, passingScore, description } = req.body;

    if (!title || !type) { res.status(400).json({ success: false, message: "Title and type are required" }); return; }

    let fileUrl = url || "";
    if (req.file) {
      fileUrl = await uploadToR2(req.file, "course-lessons");
    }

    const lesson = await CourseLesson.create({
      courseId, moduleId, title, type,
      duration: duration || "",
      url: fileUrl,
      resourceType: resourceType || "",
      passingScore: passingScore || "",
      description: description || "",
    });

    res.status(201).json({ success: true, message: "Lesson created", lesson: serialize(lesson.toObject()) });
  } catch (error: any) {
    console.error("Create lesson error:", error);
    res.status(500).json({ success: false, message: "Failed to create lesson" });
  }
};

export const updateLesson = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { lessonId } = req.params;
    const updates = { ...req.body };

    if (req.file) {
      updates.url = await uploadToR2(req.file, "course-lessons");
    }

    const lesson = await CourseLesson.findByIdAndUpdate(lessonId, updates, { new: true, runValidators: true }).lean();
    if (!lesson) { res.status(404).json({ success: false, message: "Lesson not found" }); return; }

    res.json({ success: true, message: "Lesson updated", lesson: serialize(lesson) });
  } catch (error: any) {
    console.error("Update lesson error:", error);
    res.status(500).json({ success: false, message: "Failed to update lesson" });
  }
};


export const deleteLesson = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { lessonId } = req.params;
    const lesson = await CourseLesson.findByIdAndDelete(lessonId);
    if (!lesson) { res.status(404).json({ success: false, message: "Lesson not found" }); return; }

    res.json({ success: true, message: "Lesson deleted" });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete lesson" });
  }
};

// ─── Course/Workshop Waivers (Admin) ──────────────────────────────────────────

export const getCourseWaivers = async (_req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const waivers = await Enrollment.find({ "waiverRequest.requested": true })
      .populate({
        path: "courseId",
        match: { type: "Workshop" },
        select: "title price type"
      })
      .populate("studentId", "name email phone")
      .sort("-updatedAt")
      .lean();

    const filteredWaivers = waivers.filter((w: any) => w.courseId !== null && w.courseId !== undefined);

    res.json({
      success: true,
      waivers: filteredWaivers.map((w: any) => ({
        ...w,
        _id: w._id.toString(),
        student: w.studentId,
        course: w.courseId,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch course waiver requests",
    });
  }
};

export const decideCourseWaiver = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { enrollmentId } = req.params;
    const { action, reducedFee, adminComments } = req.body;

    if (!action || (action !== "approve" && action !== "reject")) {
      res.status(400).json({ success: false, message: "Invalid action. Must be approve or reject." });
      return;
    }

    const enrollment = await Enrollment.findById(enrollmentId);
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
      } else {
        enrollment.status = "Pending Payment";
      }
    } else {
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
    } catch (e) {
      console.error("Failed to log activity:", e);
    }

    res.json({
      success: true,
      message: `Waiver request successfully ${action === "approve" ? "approved" : "rejected"}.`,
      enrollment,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to process waiver decision",
    });
  }
};
