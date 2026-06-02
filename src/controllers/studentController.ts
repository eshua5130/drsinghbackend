import { Response } from "express";
import { AuthRequest } from "../types";
import Payment from "../models/Payment";
import Course from "../models/Course";
import CourseModule from "../models/CourseModule";
import CourseLesson from "../models/CourseLesson";
import Enrollment from "../models/Enrollment";
import mongoose from "mongoose";
import { maybeUpload } from "./jobseeker/helpers";

export const checkoutCourse = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { amount, utrNumber } = req.body;

    if (!amount) {
      res.status(400).json({ success: false, message: "Amount is required" });
      return;
    }

    if (!utrNumber || !utrNumber.trim()) {
      res.status(400).json({ success: false, message: "Transaction ID / UTR number is required" });
      return;
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found" });
      return;
    }

    // Check for existing pending payment for the same course
    const existingPending = await Payment.findOne({
      user: req.user!.id,
      courseId: course._id,
      status: "pending",
    });
    if (existingPending) {
      res.status(400).json({
        success: false,
        message: "You have a pending checkout request for this course. Please wait for admin approval.",
      });
      return;
    }

    // Process receipt file upload
    const receiptFile = (req.files as any)?.receipt?.[0];
    if (!receiptFile) {
      res.status(400).json({ success: false, message: "Payment receipt screenshot is required" });
      return;
    }

    const receiptUrl = await maybeUpload(receiptFile, "student/receipts");
    if (!receiptUrl) {
      res.status(500).json({ success: false, message: "Failed to upload payment receipt" });
      return;
    }

    const payment = await Payment.create({
      user: req.user!.id,
      amount: Number(amount),
      utrNumber: utrNumber.trim(),
      receiptUrl,
      status: "pending", // Payment remains pending until verified by admin
      type: "course",
      courseId: course._id,
    });

    // Log student activity
    const StudentActivity = require("../models/StudentActivity").default;
    await StudentActivity.create({
      studentId: req.user!.id,
      text: `Successfully enrolled in ${course.title} and submitted payment proof.`
    });

    res.status(201).json({
      success: true,
      message: "Checkout submitted successfully. Awaiting admin verification.",
      payment: {
        id: payment._id.toString(),
        transactionId: payment.utrNumber,
        amount: payment.amount,
        status: payment.status,
        type: payment.type,
        receiptUrl: payment.receiptUrl,
      }
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to complete course checkout"
    });
  }
};

export const getStudentCourses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      search, type, level,
      page = "1", limit = "12", sort = "-createdAt",
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { status: "Active" };
    if (type)   filter.type   = type;
    if (level)  filter.level  = level;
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

    // Fetch enrollments and payments first to enrich course models with user contextual status
    const [courses, total, enrollments, payments] = await Promise.all([
      Course.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Course.countDocuments(filter),
      Enrollment.find({ studentId: req.user!.id }).select("courseId status").lean(),
      Payment.find({ user: req.user!.id, type: "course" }).select("courseId status").lean(),
    ]);

    const enrollmentMap = new Map(enrollments.map((e: any) => [e.courseId.toString(), e.status]));
    const paymentMap = new Map(payments.map((p: any) => [p.courseId?.toString(), p.status]));

    res.json({
      success: true,
      courses: courses.map((c) => {
        const cid = c._id.toString();
        return {
          ...c,
          _id: cid,
          enrollmentStatus: enrollmentMap.get(cid) || null,
          paymentStatus: paymentMap.get(cid) || null,
        };
      }),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch student courses" });
  }
};

export const getStudentCourseById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const course = await Course.findOne({ _id: id, status: "Active" }).lean();
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found" });
      return;
    }

    // Query enrollment and payment status for the current student
    const enrollment = await Enrollment.findOne({ courseId: id, studentId: req.user!.id }).lean();
    const payment = await Payment.findOne({ courseId: id, user: req.user!.id, type: "course" }).sort("-createdAt").lean();

    res.json({
      success: true,
      course: { ...course, _id: course._id.toString() },
      enrollment: enrollment ? {
        ...enrollment,
        _id: enrollment._id.toString(),
        courseId: enrollment.courseId.toString(),
        studentId: enrollment.studentId.toString(),
        completedLessons: (enrollment.completedLessons ?? []).map((l: any) => l.toString()),
        lastAccessedLesson: enrollment.lastAccessedLesson ? enrollment.lastAccessedLesson.toString() : null,
      } : null,
      payment: payment ? { ...payment, _id: payment._id.toString(), user: payment.user.toString(), courseId: payment.courseId?.toString() } : null,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch course details" });
  }
};

export const getStudentCourseContent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if the current student has a verified enrollment
    const isEnrolled = await Enrollment.exists({ courseId: id, studentId: req.user!.id });

    const [modules, lessons] = await Promise.all([
      CourseModule.find({ courseId: id }).sort("order").lean(),
      CourseLesson.find({ courseId: id }).lean(),
    ]);

    const moduleMap: Record<string, any[]> = {};
    lessons.forEach((l) => {
      const mid = l.moduleId.toString();
      if (!moduleMap[mid]) moduleMap[mid] = [];

      // If not enrolled, strip private details like video URL and full descriptions
      const lessonData = {
        ...l,
        _id: l._id.toString(),
        moduleId: mid,
        courseId: l.courseId.toString(),
      };

      if (!isEnrolled) {
        lessonData.url = "";
        lessonData.description = "Enroll in this course to view lesson details.";
      }

      moduleMap[mid].push(lessonData);
    });

    const result = modules.map((m) => ({
      ...m,
      _id: m._id.toString(),
      courseId: m.courseId.toString(),
      lessons: moduleMap[m._id.toString()] ?? [],
    }));

    res.json({ success: true, modules: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to fetch course content" });
  }
};

export const getStudentEnrollments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user!.id })
      .populate("courseId")
      .lean();

    res.json({
      success: true,
      enrollments: enrollments.map((e: any) => ({
        _id: e._id.toString(),
        enrolledDate: e.enrolledDate,
        progress: e.progress,
        status: e.status,
        course: e.courseId ? {
          ...e.courseId,
          _id: e.courseId._id.toString(),
          lastAccessedLesson: e.lastAccessedLesson ? e.lastAccessedLesson.toString() : null
        } : null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch student enrollments"
    });
  }
};

export const completeStudentLesson = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, lessonId } = req.params;

    const enrollment = await Enrollment.findOne({ courseId: id, studentId: req.user!.id });
    if (!enrollment) {
      res.status(404).json({ success: false, message: "Enrollment not found for this course." });
      return;
    }

    const lesson = await CourseLesson.findById(lessonId);
    const courseObj = await Course.findById(id);
    const StudentActivity = require("../models/StudentActivity").default;

    const lessonObjectId = new mongoose.Types.ObjectId(lessonId);
    let completedStrings = (enrollment.completedLessons ?? []).map(l => l.toString());
    
    if (!completedStrings.includes(lessonId)) {
      enrollment.completedLessons.push(lessonObjectId);
      completedStrings.push(lessonId);

      if (lesson && courseObj) {
        await StudentActivity.create({
          studentId: req.user!.id,
          text: `Completed lesson: ${lesson.title} in ${courseObj.title}.`
        });
      }
    }

    // Set as last accessed
    enrollment.lastAccessedLesson = lessonObjectId;

    // Calculate progress
    const totalLessons = await CourseLesson.countDocuments({ courseId: id });
    if (totalLessons > 0) {
      const prevProgress = enrollment.progress;
      enrollment.progress = Math.round((enrollment.completedLessons.length / totalLessons) * 100);
      if (enrollment.progress === 100) {
        enrollment.status = "Completed";
        if (prevProgress < 100 && courseObj) {
          await StudentActivity.create({
            studentId: req.user!.id,
            text: `Earned Certificate of Excellence in ${courseObj.title}.`
          });
        }
      } else {
        enrollment.status = "On Track";
      }
    }

    await enrollment.save();

    res.json({
      success: true,
      message: "Lesson marked as complete.",
      progress: enrollment.progress,
      completedLessons: completedStrings,
      lastAccessedLesson: enrollment.lastAccessedLesson.toString()
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to mark lesson complete" });
  }
};

export const accessStudentLesson = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, lessonId } = req.params;

    const enrollment = await Enrollment.findOne({ courseId: id, studentId: req.user!.id });
    if (!enrollment) {
      res.status(404).json({ success: false, message: "Enrollment not found for this course." });
      return;
    }

    // Set as last accessed
    enrollment.lastAccessedLesson = new mongoose.Types.ObjectId(lessonId);
    await enrollment.save();

    res.json({
      success: true,
      message: "Last accessed lesson updated.",
      lastAccessedLesson: enrollment.lastAccessedLesson.toString()
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to update last accessed lesson" });
  }
};

export const getStudentActivities = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const StudentActivity = require("../models/StudentActivity").default;
    const activities = await StudentActivity.find({ studentId: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.json({
      success: true,
      activities: activities.map((act: any) => ({
        _id: act._id.toString(),
        text: act.text,
        createdAt: act.createdAt
      }))
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch recent activities"
    });
  }
};
