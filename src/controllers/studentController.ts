import { Response } from "express";
import { AuthRequest } from "../types";
import Payment from "../models/Payment";
import Course from "../models/Course";
import CourseModule from "../models/CourseModule";
import CourseLesson from "../models/CourseLesson";
import Enrollment from "../models/Enrollment";
import CourseLessonQuestion from "../models/CourseLessonQuestion";
import mongoose from "mongoose";
import { maybeUpload } from "./jobseeker/helpers";
import SkillTest from "../models/SkillTest";
import SkillQuestion from "../models/SkillQuestion";
import SkillResult from "../models/SkillResult";
import AssignedTest from "../models/AssignedTest";

export const checkoutCourse = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { amount, utrNumber, billingDetails } = req.body;

    if (!amount) {
      res.status(400).json({ success: false, message: "Amount is required" });
      return;
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found" });
      return;
    }

    // Check if free course or waiver reduced fee is 0
    const enrollment = await Enrollment.findOne({
      courseId: course._id,
      studentId: req.user!.id,
    });

    const basePrice = course.price ?? 0;
    const GST_RATE = 0.18;
    const gstAmount = Math.round(basePrice * GST_RATE);
    const totalWithGst = basePrice + gstAmount;
    const requiredPrice = (enrollment && enrollment.finalPrice !== undefined)
      ? enrollment.finalPrice
      : totalWithGst;

    if (Number(amount) === 0 || course.price === 0 || requiredPrice === 0) {
      if (enrollment && enrollment.status !== "Pending Waiver" && enrollment.status !== "Pending Payment") {
        res
          .status(400)
          .json({
            success: false,
            message: "You are already enrolled in this course.",
          });
        return;
      }

      await Enrollment.findOneAndUpdate(
        { courseId: course._id, studentId: req.user!.id },
        {
          courseId: course._id,
          studentId: req.user!.id,
          status: "On Track",
          progress: 0,
        },
        { upsert: true, new: true }
      );

      const StudentActivity = require("../models/StudentActivity").default;
      await StudentActivity.create({
        studentId: req.user!.id,
        text: `Successfully enrolled in free course: ${course.title}.`,
      });

      res.status(201).json({
        success: true,
        message: "Successfully enrolled in free course.",
        isFree: true,
      });
      return;
    }

    if (!utrNumber || !utrNumber.trim()) {
      res.status(400).json({
        success: false,
        message: "Transaction ID / UTR number is required",
      });
      return;
    }

    // Calculate total verified payments
    const verifiedPayments = await Payment.find({
      user: req.user!.id,
      courseId: course._id,
      status: "verified",
      type: "course",
    });
    const totalVerifiedPaid = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);

    if (totalVerifiedPaid >= requiredPrice) {
      res.status(400).json({
        success: false,
        message: "You have already paid the full amount for this course.",
      });
      return;
    }

    const remainingBalance = requiredPrice - totalVerifiedPaid;
    if (Number(amount) > remainingBalance) {
      res.status(400).json({
        success: false,
        message: `Amount exceeds the remaining balance of ₹${remainingBalance}.`,
      });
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
        message:
          "You have a pending checkout request for this course. Please wait for admin approval.",
      });
      return;
    }

    // Process receipt file upload
    const receiptFile = (req.files as any)?.receipt?.[0];
    if (!receiptFile) {
      res.status(400).json({
        success: false,
        message: "Payment receipt screenshot is required",
      });
      return;
    }

    const receiptUrl = await maybeUpload(receiptFile, "student/receipts");
    if (!receiptUrl) {
      res
        .status(500)
        .json({ success: false, message: "Failed to upload payment receipt" });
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
      billingDetails: billingDetails ? JSON.parse(billingDetails) : null,
    });

    // Log student activity
    const StudentActivity = require("../models/StudentActivity").default;
    await StudentActivity.create({
      studentId: req.user!.id,
      text: `Successfully enrolled in ${course.title} and submitted payment proof.`,
    });

    // Send payment submission notification
    try {
      const User = require("../models/User").default;
      const user = await User.findById(req.user!.id);
      if (user) {
        const {
          sendPaymentSubmitSMS,
          sendPaymentSubmitEmail,
        } = require("../services/msg91");
        const notificationVars = {
          name: user.name || "User",
          amount: Number(amount),
          item: course.title,
        };
        if (user.phone) {
          await sendPaymentSubmitSMS(user.phone, notificationVars);
        }
        if (user.email) {
          await sendPaymentSubmitEmail(user.email, notificationVars);
        }
      }
    } catch (err: any) {
      console.warn(
        `[Checkout Notification Error] Failed to send submission notifications: ${err.message}`,
      );
    }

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
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to complete course checkout",
    });
  }
};

export const getStudentCourses = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const {
      search,
      type,
      level,
      page = "1",
      limit = "12",
      sort = "-createdAt",
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {
      status: "Active",
      type: type || "Course",
    };
    if (level) filter.level = level;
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

    // Fetch enrollments and payments first to enrich course models with user contextual status
    const [courses, total, enrollments, payments] = await Promise.all([
      Course.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Course.countDocuments(filter),
      Enrollment.find({ studentId: req.user!.id })
        .select("courseId status")
        .lean(),
      Payment.find({ user: req.user!.id, type: "course" })
        .select("courseId status amount")
        .lean(),
    ]);

    const enrollmentMap = new Map(
      enrollments.map((e: any) => [e.courseId.toString(), e.status]),
    );

    const coursePaymentsMap = new Map<string, {
      paymentStatus: string | null;
      totalVerifiedPaid: number;
      hasPendingPayment: boolean;
    }>();

    payments.forEach((p: any) => {
      if (!p.courseId) return;
      const cid = p.courseId.toString();
      const existing = coursePaymentsMap.get(cid) || {
        paymentStatus: null,
        totalVerifiedPaid: 0,
        hasPendingPayment: false,
      };

      if (p.status === "verified") {
        existing.totalVerifiedPaid += p.amount;
        existing.paymentStatus = "verified";
      } else if (p.status === "pending") {
        existing.hasPendingPayment = true;
      }

      if (!existing.paymentStatus || existing.paymentStatus !== "verified") {
        existing.paymentStatus = p.status;
      }

      coursePaymentsMap.set(cid, existing);
    });

    res.json({
      success: true,
      courses: courses.map((c) => {
        const cid = c._id.toString();
        const paymentData = coursePaymentsMap.get(cid) || {
          paymentStatus: null,
          totalVerifiedPaid: 0,
          hasPendingPayment: false,
        };
        return {
          ...c,
          _id: cid,
          enrollmentStatus: enrollmentMap.get(cid) || null,
          paymentStatus: paymentData.paymentStatus,
          totalVerifiedPaid: paymentData.totalVerifiedPaid,
          hasPendingPayment: paymentData.hasPendingPayment,
        };
      }),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch student courses" });
  }
};

export const getStudentCourseById = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const course = await Course.findOne({ _id: id, status: "Active" }).lean();
    if (!course) {
      res.status(404).json({ success: false, message: "Course not found" });
      return;
    }

    // Query enrollment and payment status for the current student
    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    }).lean();
    const payments = await Payment.find({
      courseId: id,
      user: req.user!.id,
      type: "course",
    })
      .sort("-createdAt")
      .lean();

    const totalVerifiedPaid = payments
      .filter((p: any) => p.status === "verified")
      .reduce((sum: number, p: any) => sum + p.amount, 0);

    const hasPendingPayment = payments.some((p: any) => p.status === "pending");

    res.json({
      success: true,
      course: { ...course, _id: course._id.toString() },
      enrollment: enrollment
        ? {
          ...enrollment,
          _id: enrollment._id.toString(),
          courseId: enrollment.courseId.toString(),
          studentId: enrollment.studentId.toString(),
          completedLessons: (enrollment.completedLessons ?? []).map(
            (l: any) => l.toString(),
          ),
          lastAccessedLesson: enrollment.lastAccessedLesson
            ? enrollment.lastAccessedLesson.toString()
            : null,
        }
        : null,
      payment: payments.length > 0
        ? {
          ...payments[0],
          _id: payments[0]._id.toString(),
          user: payments[0].user.toString(),
          courseId: payments[0].courseId?.toString(),
        }
        : null,
      payments: payments.map((p: any) => ({
        ...p,
        _id: p._id.toString(),
        user: p.user.toString(),
        courseId: p.courseId?.toString(),
      })),
      totalVerifiedPaid,
      hasPendingPayment,
    });
  } catch (error: any) {
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch course details" });
  }
};

export const getStudentCourseContent = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if the current student has a verified enrollment
    const isEnrolled = await Enrollment.exists({
      courseId: id,
      studentId: req.user!.id,
    });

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
        lessonData.description =
          "Enroll in this course to view lesson details.";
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
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch course content" });
  }
};

export const getStudentEnrollments = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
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
        course: e.courseId
          ? {
            ...e.courseId,
            _id: e.courseId._id.toString(),
            lastAccessedLesson: e.lastAccessedLesson
              ? e.lastAccessedLesson.toString()
              : null,
          }
          : null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch student enrollments",
    });
  }
};

export const completeStudentLesson = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id, lessonId } = req.params;

    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrollment) {
      res.status(404).json({
        success: false,
        message: "Enrollment not found for this course.",
      });
      return;
    }

    const lesson = await CourseLesson.findById(lessonId);
    const courseObj = await Course.findById(id);
    const StudentActivity = require("../models/StudentActivity").default;

    const lessonObjectId = new mongoose.Types.ObjectId(lessonId);
    let completedStrings = (enrollment.completedLessons ?? []).map((l) =>
      l.toString(),
    );

    if (!completedStrings.includes(lessonId)) {
      enrollment.completedLessons.push(lessonObjectId);
      completedStrings.push(lessonId);

      if (lesson && courseObj) {
        await StudentActivity.create({
          studentId: req.user!.id,
          text: `Completed lesson: ${lesson.title} in ${courseObj.title}.`,
        });
      }
    }

    // Set as last accessed
    enrollment.lastAccessedLesson = lessonObjectId;

    // Calculate progress — count only lessons that belong to active modules
    const moduleIds = await CourseModule.find({ courseId: id }).distinct("_id");
    const totalLessons = await CourseLesson.countDocuments({
      courseId: id,
      moduleId: { $in: moduleIds },
    });
    if (totalLessons > 0) {
      const prevProgress = enrollment.progress;
      enrollment.progress = Math.round(
        (enrollment.completedLessons.length / totalLessons) * 100,
      );
      if (enrollment.progress === 100) {
        enrollment.status = "Completed";
        if (prevProgress < 100 && courseObj) {
          await StudentActivity.create({
            studentId: req.user!.id,
            text: `Earned Certificate of Excellence in ${courseObj.title}.`,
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
      lastAccessedLesson: enrollment.lastAccessedLesson.toString(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to mark lesson complete",
    });
  }
};

export const completeWorkshop = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const StudentActivity = require("../models/StudentActivity").default;

    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrollment) {
      res
        .status(404)
        .json({
          success: false,
          message: "Enrollment not found for this workshop.",
        });
      return;
    }

    const courseObj = await Course.findById(id);

    enrollment.progress = 100;
    enrollment.status = "Completed";
    await enrollment.save();

    if (courseObj) {
      await StudentActivity.create({
        studentId: req.user!.id,
        text: `Completed workshop: ${courseObj.title}.`,
      });
    }

    res.json({ success: true, message: "Workshop marked as complete." });
  } catch (error: any) {
    res
      .status(500)
      .json({
        success: false,
        message: error.message || "Failed to mark workshop complete",
      });
  }
};

export const accessStudentLesson = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id, lessonId } = req.params;

    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrollment) {
      res.status(404).json({
        success: false,
        message: "Enrollment not found for this course.",
      });
      return;
    }

    // Set as last accessed
    enrollment.lastAccessedLesson = new mongoose.Types.ObjectId(lessonId);
    await enrollment.save();

    res.json({
      success: true,
      message: "Last accessed lesson updated.",
      lastAccessedLesson: enrollment.lastAccessedLesson.toString(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update last accessed lesson",
    });
  }
};

export const getStudentActivities = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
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
        createdAt: act.createdAt,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch recent activities",
    });
  }
};

// Helper to shuffle arrays using Fisher-Yates algorithm
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ─── Assessment: Get questions (no correct answers exposed) ───────────────────
export const getLessonQuestions = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id, lessonId } = req.params;

    // Must be enrolled to take assessment
    const enrolled = await Enrollment.exists({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrolled) {
      res.status(403).json({
        success: false,
        message: "Enroll in this course to access assessments.",
      });
      return;
    }

    const questions = await CourseLessonQuestion.find({ lessonId })
      .sort("order")
      .lean();

    // Strip correct answer before sending to student
    const safe = questions.map((q) => ({
      _id: q._id.toString(),
      question: q.question,
      options: q.options,
      explanation: q.explanation || "",
    }));

    const shuffledQuestions = shuffleArray(safe);

    res.json({
      success: true,
      questions: shuffledQuestions,
      total: shuffledQuestions.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch questions",
    });
  }
};

// ─── Assessment: Submit answers and score ────────────────────────────────────
export const submitAssessment = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id, lessonId } = req.params;
    // answers: { [questionId]: "A" | "B" | "C" | "D" }
    const { answers } = req.body as { answers: Record<string, string> };

    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrollment) {
      res
        .status(404)
        .json({ success: false, message: "Enrollment not found." });
      return;
    }

    const questions = await CourseLessonQuestion.find({ lessonId })
      .sort("order")
      .lean();
    if (questions.length === 0) {
      res.status(400).json({
        success: false,
        message: "No questions found for this assessment.",
      });
      return;
    }

    // Score the answers
    let correct = 0;
    const results = questions.map((q) => {
      const studentAnswer = (answers[q._id.toString()] || "").toUpperCase();
      const isCorrect = studentAnswer === q.correctAnswer;
      if (isCorrect) correct++;
      return {
        questionId: q._id.toString(),
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        studentAnswer,
        isCorrect,
        explanation: q.explanation || "",
      };
    });

    const score = Math.round((correct / questions.length) * 100);

    // Fetch lesson for passingScore
    const lesson = await CourseLesson.findById(lessonId).lean();
    const passingScoreStr = lesson?.passingScore || "70%";
    const passingScore =
      parseInt(passingScoreStr.replace(/[^0-9]/g, ""), 10) || 70;
    const passed = score >= passingScore;

    // Log activity
    const courseObj = await Course.findById(id).lean();
    const StudentActivity = require("../models/StudentActivity").default;

    // If passed, mark lesson as complete automatically
    if (passed) {
      const lessonObjectId = new mongoose.Types.ObjectId(lessonId);
      let completedStrings = (enrollment.completedLessons ?? []).map((l) =>
        l.toString(),
      );

      if (!completedStrings.includes(lessonId)) {
        enrollment.completedLessons.push(lessonObjectId);
        completedStrings.push(lessonId);

        if (lesson && courseObj) {
          await StudentActivity.create({
            studentId: req.user!.id,
            text: `Passed assessment: ${lesson.title} in ${courseObj.title} with ${score}%.`,
          });
        }
      }

      enrollment.lastAccessedLesson = lessonObjectId;

      // Recalculate progress — count only lessons in active modules
      const moduleIds = await CourseModule.find({ courseId: id }).distinct(
        "_id",
      );
      const totalLessons = await CourseLesson.countDocuments({
        courseId: id,
        moduleId: { $in: moduleIds },
      });
      if (totalLessons > 0) {
        const prevProgress = enrollment.progress;
        enrollment.progress = Math.round(
          (enrollment.completedLessons.length / totalLessons) * 100,
        );
        if (enrollment.progress === 100) {
          enrollment.status = "Completed";
          if (prevProgress < 100 && courseObj) {
            await StudentActivity.create({
              studentId: req.user!.id,
              text: `Earned Certificate of Excellence in ${courseObj.title}.`,
            });
          }
        } else {
          enrollment.status = "On Track";
        }
      }

      await enrollment.save();
    }

    res.json({
      success: true,
      score,
      correct,
      total: questions.length,
      passed,
      passingScore,
      results,
      progress: enrollment.progress,
      completedLessons: (enrollment.completedLessons ?? []).map((l) =>
        l.toString(),
      ),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit assessment",
    });
  }
};

// ─── Standalone Skill Tests (Assigned) ───────────────────────────────────────

export const getStudentAssignedTests = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const assignments = await AssignedTest.find({ studentId })
      .populate({
        path: "testId",
        match: { status: "Active" },
        populate: { path: "course", select: "title" },
      })
      .populate("resultId")
      .lean();

    const activeAssignments = assignments.filter((a: any) => a.testId != null);

    res.json({
      success: true,
      assignments: activeAssignments.map((a: any) => ({
        _id: a._id.toString(),
        testId: a.testId?._id?.toString() ?? "",
        testTitle: a.testId?.title ?? "Unknown Test",
        duration: a.testId?.duration ?? "60 minutes",
        passingScore: a.testId?.passingScore ?? 70,
        courseName: a.testId?.course?.title ?? "Unknown Course",
        status: a.status,
        assignedAt: a.assignedAt,
        completedAt: a.completedAt,
        retakeRequested: a.retakeRequested,
        result: a.resultId
          ? {
            _id: a.resultId._id.toString(),
            score: a.resultId.score,
            grade: a.resultId.grade,
            correctAnswers: a.resultId.correctAnswers,
            totalQuestions: a.resultId.totalQuestions,
            duration: a.resultId.duration,
            status: a.resultId.status,
            createdAt: a.resultId.createdAt,
          }
          : null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch student assigned tests",
    });
  }
};

export const getStudentAssignedTestById = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { id } = req.params;

    const assignment: any = await AssignedTest.findOne({ _id: id, studentId })
      .populate({
        path: "testId",
        populate: { path: "course", select: "title" },
      })
      .populate("resultId")
      .lean();

    if (!assignment || !assignment.testId || assignment.testId.status !== "Active") {
      res
        .status(404)
        .json({ success: false, message: "Assigned test not found or not active" });
      return;
    }

    res.json({
      success: true,
      assignment: {
        _id: assignment._id.toString(),
        testId: assignment.testId?._id?.toString() ?? "",
        testTitle: assignment.testId?.title ?? "Unknown Test",
        duration: assignment.testId?.duration ?? "60 minutes",
        passingScore: assignment.testId?.passingScore ?? 70,
        courseName: assignment.testId?.course?.title ?? "Unknown Course",
        status: assignment.status,
        assignedAt: assignment.assignedAt,
        completedAt: assignment.completedAt,
        retakeRequested: assignment.retakeRequested,
        result: assignment.resultId
          ? {
            _id: assignment.resultId._id.toString(),
            score: assignment.resultId.score,
            grade: assignment.resultId.grade,
            correctAnswers: assignment.resultId.correctAnswers,
            totalQuestions: assignment.resultId.totalQuestions,
            duration: assignment.resultId.duration,
            status: assignment.resultId.status,
            createdAt: assignment.resultId.createdAt,
          }
          : null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch assigned test details",
    });
  }
};

export const getStudentAssignedTestQuestions = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { id: assignedTestId } = req.params;

    const assignment = await AssignedTest.findOne({
      _id: assignedTestId,
      studentId,
    }).populate("testId");

    if (!assignment || !assignment.testId || (assignment.testId as any).status !== "Active") {
      res
        .status(404)
        .json({ success: false, message: "Assigned test not found or not active" });
      return;
    }

    const questions = await SkillQuestion.find({ testId: assignment.testId })
      .sort("createdAt")
      .lean();

    // Serialize and hide correct answer
    const mappedQuestions = questions.map((q: any) => ({
      id: q._id.toString(),
      question: q.question,
      options: [
        { id: "A", text: q.options.a },
        { id: "B", text: q.options.b },
        { id: "C", text: q.options.c },
        { id: "D", text: q.options.d },
      ],
    }));

    const shuffledQuestions = shuffleArray(mappedQuestions);

    res.json({
      success: true,
      questions: shuffledQuestions,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch questions",
    });
  }
};

export const submitStudentAssignedTest = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { id: assignedTestId } = req.params;
    const { answers, duration = "", violations = 0 } = req.body;

    const assignment = await AssignedTest.findOne({
      _id: assignedTestId,
      studentId,
    }).populate("testId");
    if (!assignment || !assignment.testId || (assignment.testId as any).status !== "Active") {
      res
        .status(404)
        .json({ success: false, message: "Assigned test not found or not active" });
      return;
    }

    if (assignment.status === "Completed") {
      res.status(400).json({
        success: false,
        message: "This test has already been completed",
      });
      return;
    }

    const test = assignment.testId as any;
    const questions = await SkillQuestion.find({ testId: test._id }).lean();

    if (questions.length === 0) {
      res
        .status(400)
        .json({ success: false, message: "No questions found for this test" });
      return;
    }

    let correct = 0;
    const results = questions.map((q: any) => {
      const questionIdStr = q._id.toString();
      const studentAnswer = (answers[questionIdStr] || "").toUpperCase();
      const correctAnswer = q.correctAnswer.toUpperCase();
      const isCorrect = studentAnswer === correctAnswer;
      if (isCorrect) correct++;

      return {
        questionId: questionIdStr,
        studentAnswer,
        correctAnswer,
        isCorrect,
      };
    });

    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= (test.passingScore ?? 70);
    const status = passed ? "Passed" : "Failed";

    // Grade boundary
    let grade = "F";
    if (score >= 90) grade = "A+";
    else if (score >= 80) grade = "A";
    else if (score >= 70) grade = "B";
    else if (score >= 60) grade = "C";
    else if (score >= 50) grade = "D";

    // Create SkillResult
    const skillResult = await SkillResult.create({
      testId: test._id,
      studentId,
      score,
      grade,
      correctAnswers: correct,
      totalQuestions: questions.length,
      duration,
      status,
      violations,
    });

    // Update assignment
    assignment.status = "Completed";
    assignment.completedAt = new Date();
    assignment.resultId = skillResult._id;
    await assignment.save();

    // Update SkillTest aggregates
    const allResults = await SkillResult.find({ testId: test._id }).lean();
    const totalAttempts = allResults.length;
    const passedAttempts = allResults.filter(
      (r) => r.status === "Passed",
    ).length;
    const sumScores = allResults.reduce((sum, r) => sum + r.score, 0);

    test.attempts = totalAttempts;
    test.passRate = Math.round((passedAttempts / totalAttempts) * 100);
    test.averageScore = Math.round(sumScores / totalAttempts);
    await test.save();

    res.json({
      success: true,
      message: "Test submitted and graded successfully",
      result: {
        _id: skillResult._id.toString(),
        score,
        grade,
        correctAnswers: correct,
        totalQuestions: questions.length,
        duration,
        status,
        createdAt: skillResult.createdAt,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit skill test",
    });
  }
};

export const requestRetake = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { id } = req.params;

    const assignment = await AssignedTest.findOne({ _id: id, studentId });
    if (!assignment) {
      res
        .status(404)
        .json({ success: false, message: "Assigned test not found" });
      return;
    }

    if (assignment.status !== "Completed") {
      res.status(400).json({
        success: false,
        message: "Only completed tests can be requested for retake",
      });
      return;
    }

    assignment.retakeRequested = true;
    await assignment.save();

    res.json({
      success: true,
      message: "Retake requested successfully",
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to request retake",
    });
  }
};

// ─── Certificates ─────────────────────────────────────────────────────────────

export const getStudentCertificates = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;

    // 1. Issued certificates
    const Certificate = require("../models/Certificate").default;
    const InternshipApplication = require("../models/InternshipApplication").default;

    const issued = await Certificate.find({ studentId })
      .populate("courseId", "title type instructor skills")
      .populate("internshipId", "title")
      .populate("enrollmentId", "enrolledDate updatedAt")
      .populate("applicationId", "appliedAt updatedAt")
      .lean();

    // 2. Completed enrollments WITHOUT a certificate (pending)
    const issuedEnrollmentIds = new Set(
      issued.map((c: any) => c.enrollmentId?._id?.toString() ?? c.enrollmentId?.toString()).filter(Boolean)
    );
    const issuedApplicationIds = new Set(
      issued.map((c: any) => c.applicationId?._id?.toString() ?? c.applicationId?.toString()).filter(Boolean)
    );

    const completedEnrollments = await Enrollment.find({
      studentId,
      status: "Completed",
    })
      .populate("courseId", "title type instructor skills")
      .lean();

    const pendingCourse = completedEnrollments
      .filter((e: any) => !issuedEnrollmentIds.has(e._id.toString()))
      .map((e: any) => ({
        enrollmentId: e._id.toString(),
        courseId: e.courseId?._id?.toString() ?? "",
        courseName: e.courseId?.title ?? "Unknown Course",
        courseType: e.courseId?.type ?? "Course",
        instructor: e.courseId?.instructor ?? "",
        skills: e.courseId?.skills ?? [],
        completedAt: e.updatedAt,
        progress: e.progress,
      }));

    const completedInternships = await InternshipApplication.find({
      studentId,
      status: "Completed",
    })
      .populate("internshipId", "title")
      .lean();

    const pendingInternship = completedInternships
      .filter((a: any) => !issuedApplicationIds.has(a._id.toString()))
      .map((a: any) => ({
        enrollmentId: a._id.toString(), // frontend expects enrollmentId
        courseId: a.internshipId?._id?.toString() ?? "",
        courseName: a.internshipId?.title ?? "Unknown Internship",
        courseType: "Internship",
        instructor: "N/A",
        skills: [],
        completedAt: a.updatedAt,
        progress: 100,
      }));

    const pending = [...pendingCourse, ...pendingInternship];

    // 3. In-progress enrollments
    const inProgress = await Enrollment.find({
      studentId,
      status: { $ne: "Completed" },
    })
      .populate("courseId", "title type instructor")
      .lean();

    res.json({
      success: true,
      issued: issued.map((c: any) => ({
        _id: c._id.toString(),
        certificateNo: c.certificateNo,
        courseId: c.courseId?._id?.toString() ?? c.internshipId?._id?.toString() ?? "",
        courseName: c.courseName || c.courseId?.title || c.internshipId?.title || "Unknown",
        courseType: c.referenceType === "Internship" ? "Internship" : (c.courseId?.type || "Course"),
        instructor: c.courseId?.instructor ?? "N/A",
        skills: c.courseId?.skills ?? [],
        issuedAt: c.issuedAt,
        validityDate: c.validityDate,
        courseDirector: c.courseDirector,
        score: c.score,
        grade: c.grade,
        studentName: c.studentName,
        enrolledDate:
          (c.enrollmentId as any)?.enrolledDate ?? (c.applicationId as any)?.appliedAt ?? c.createdAt ?? c.issuedAt,
        completedDate: (c.enrollmentId as any)?.updatedAt ?? (c.applicationId as any)?.updatedAt ?? c.issuedAt,
      })),
      pending,
      inProgress: inProgress.map((e: any) => ({
        enrollmentId: e._id.toString(),
        courseId: e.courseId?._id?.toString() ?? "",
        courseName: e.courseId?.title ?? "Unknown Course",
        courseType: e.courseId?.type ?? "Course",
        instructor: e.courseId?.instructor ?? "",
        progress: e.progress,
      })),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch certificates",
    });
  }
};

// ─── Dashboard ────────────────────────────────────────────────────────────────

export const getStudentDashboard = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const studentId = req.user!.id;

    // 1. Fetch all enrollments for statistics and continue-learning
    const enrollments = await Enrollment.find({ studentId })
      .populate(
        "courseId",
        "title duration type instructor thumbnail lastAccessedLesson",
      )
      .sort({ updatedAt: -1 })
      .lean();

    // 2. Fetch total issued certificates count
    const Certificate = require("../models/Certificate").default;
    const certificatesCount = await Certificate.countDocuments({ studentId });

    // Calculate stats
    const enrolledCount = enrollments.length;
    const inProgressCount = enrollments.filter(
      (e: any) => e.progress > 0 && e.progress < 100,
    ).length;
    const completedCount = enrollments.filter(
      (e: any) => e.progress === 100,
    ).length;

    // 3. Continue learning list (active enrollments, limit 3)
    const activeEnrollments = enrollments.filter((e: any) => e.progress < 100);
    const continueLearning = activeEnrollments.slice(0, 3).map((e: any) => {
      return {
        _id: e.courseId?._id?.toString() ?? "",
        title: e.courseId?.title ?? "Enrolled Course",
        nextLesson: "Resume syllabus modules",
        timeLeft: e.courseId?.duration ?? "Self-paced",
        progress: e.progress,
        lastAccessedLesson: e.lastAccessedLesson?.toString() ?? null,
      };
    });

    // 4. Fetch upcoming / assigned tests (status: Assigned or Started)
    const upcomingTestsData = await AssignedTest.find({
      studentId,
      status: { $in: ["Assigned", "Started"] },
    })
      .populate({
        path: "testId",
        select: "title duration",
      })
      .populate({
        path: "courseId",
        select: "title",
      })
      .sort({ assignedAt: -1 })
      .lean();

    const upcomingTests = upcomingTestsData.map((t: any) => {
      const assignedDate = t.assignedAt
        ? new Date(t.assignedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        : "N/A";
      return {
        _id: t._id.toString(),
        title: t.courseId?.title ?? "Skill Test",
        topic: t.testId?.title ?? "Assessment",
        date: assignedDate,
        status: t.status,
      };
    });

    // 5. Recommended Courses (Active courses, not enrolled, limit 3)
    const enrolledCourseIds = enrollments
      .map((e: any) => e.courseId?._id)
      .filter(Boolean);
    const recommendedCoursesData = await Course.find({
      status: "Active",
      _id: { $nin: enrolledCourseIds },
    })
      .sort({ rating: -1, enrolled: -1 })
      .limit(3)
      .lean();

    const recommendedCourses = recommendedCoursesData.map((c: any) => ({
      _id: c._id.toString(),
      title: c.title,
      students: c.enrolled ?? 0,
      rating: c.rating ?? 0,
      thumbnail: c.thumbnail ?? "",
      price: c.price ?? 0,
    }));

    res.json({
      success: true,
      data: {
        stats: {
          enrolledCourses: enrolledCount,
          inProgress: inProgressCount,
          completed: completedCount,
          certificates: certificatesCount,
        },
        continueLearning,
        upcomingTests,
        recommendedCourses,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch dashboard data",
    });
  }
};

// ─── Rate Course / Workshop ──────────────────────────────────────────────────
export const rateCourse = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        message: "Rating must be a number between 1 and 5",
      });
      return;
    }

    const enrollment = await Enrollment.findOne({
      courseId: id,
      studentId: req.user!.id,
    });
    if (!enrollment) {
      res.status(404).json({
        success: false,
        message: "Enrollment not found for this course.",
      });
      return;
    }

    // Re-derive progress from module-scoped lesson count to handle stale values
    if (enrollment.status !== "Completed" || enrollment.progress < 100) {
      const moduleIds = await CourseModule.find({ courseId: id }).distinct(
        "_id",
      );
      const totalLessons = await CourseLesson.countDocuments({
        courseId: id,
        moduleId: { $in: moduleIds },
      });
      if (totalLessons > 0) {
        const recalculated = Math.round(
          (enrollment.completedLessons.length / totalLessons) * 100,
        );
        if (recalculated === 100) {
          enrollment.progress = 100;
          enrollment.status = "Completed";
          await enrollment.save();
        }
      }
    }

    if (enrollment.status !== "Completed" && enrollment.progress < 100) {
      res.status(400).json({
        success: false,
        message: "You must complete the course or workshop before rating it.",
      });
      return;
    }

    // Save rating details to enrollment
    enrollment.rating = Number(rating);
    enrollment.ratingComment = comment || "";
    enrollment.ratingDate = new Date();
    await enrollment.save();

    // Calculate the new average rating of the Course
    const courseObj = await Course.findById(id);
    if (courseObj) {
      const result = await Enrollment.aggregate([
        {
          $match: {
            courseId: new mongoose.Types.ObjectId(id),
            rating: { $exists: true, $ne: null },
          },
        },
        { $group: { _id: null, avgRating: { $avg: "$rating" } } },
      ]);

      const avg = result[0]?.avgRating || Number(rating);
      courseObj.rating = parseFloat(avg.toFixed(1));
      await courseObj.save();
    }

    res.json({
      success: true,
      message: "Thank you for rating the course/workshop!",
      rating: enrollment.rating,
      ratingComment: enrollment.ratingComment,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to rate course",
    });
  }
};

// ─── Request Course/Workshop Waiver ──────────────────────────────────────────
export const requestCourseWaiver = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params; // course/workshop ID
    const { reason } = req.body;

    const User = require("../models/User").default;
    const currentUser = await User.findById(req.user!.id);
    if (!currentUser || (currentUser.userType !== "student" && req.user!.role !== "student")) {
      res.status(403).json({ success: false, message: "Only students are allowed to request workshop waivers." });
      return;
    }

    if (!reason || !reason.trim()) {
      res.status(400).json({ success: false, message: "Waiver reason is required" });
      return;
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404).json({ success: false, message: "Course/Workshop not found" });
      return;
    }

    if (course.type !== "Workshop") {
      res.status(400).json({ success: false, message: "Waiver requests are only allowed for workshops." });
      return;
    }

    // Check if they are already enrolled
    let enrollment = await Enrollment.findOne({
      courseId: course._id,
      studentId: req.user!.id,
    });

    if (enrollment && enrollment.status !== "Pending Waiver" && enrollment.status !== "Pending Payment") {
      res.status(400).json({
        success: false,
        message: "You are already enrolled in this course.",
      });
      return;
    }

    const basePrice = course.price ?? 0;
    const GST_RATE = 0.18;
    const gstAmount = Math.round(basePrice * GST_RATE);
    const totalWithGst = basePrice + gstAmount;

    if (!enrollment) {
      enrollment = await Enrollment.create({
        courseId: course._id,
        studentId: req.user!.id,
        status: "Pending Waiver",
        progress: 0,
        originalPrice: totalWithGst,
        finalPrice: totalWithGst,
      });
    } else {
      enrollment.status = "Pending Waiver";
    }

    enrollment.waiverRequest = {
      requested: true,
      reason: reason.trim(),
      status: "Pending",
      requestedAt: new Date(),
      reducedFee: 0,
      adminComments: "",
    };

    await enrollment.save();

    res.json({
      success: true,
      message: "Waiver request submitted successfully.",
      enrollment: {
        ...enrollment.toObject(),
        _id: enrollment._id.toString(),
        courseId: enrollment.courseId.toString(),
        studentId: enrollment.studentId.toString(),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to request waiver",
    });
  }
};
