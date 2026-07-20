import { Response as ExpressResponse } from "express";
import SkillTest from "../../models/SkillTest";
import SkillQuestion from "../../models/SkillQuestion";
import SkillResult from "../../models/SkillResult";
import AssignedTest from "../../models/AssignedTest";
import User from "../../models/User";
import Enrollment from "../../models/Enrollment";
import { AuthRequest } from "../../types";

const serialize = (doc: any) => ({ ...doc, _id: doc._id.toString() });

// ─── Stats ────────────────────────────────────────────────────────────────────

export const getSkillStats = async (_req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const [totalTests, activeTests, totalAttempts, avgResult] = await Promise.all([
      SkillTest.countDocuments(),
      SkillTest.countDocuments({ status: "Active" }),
      SkillResult.countDocuments(),
      SkillResult.aggregate([
        { $group: { _id: null, avgPassRate: { $avg: { $cond: [{ $eq: ["$status", "Passed"] }, 1, 0] } } } }
      ])
    ]);

    res.json({
      success: true,
      stats: {
        totalTests,
        activeTests,
        totalAttempts,
        passRate: avgResult[0] ? Math.round(avgResult[0].avgPassRate * 100) : 0,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch skill stats" });
  }
};

// ─── Skill Test CRUD ──────────────────────────────────────────────────────────

export const getSkillTests = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { search, course, status, page = "1", limit = "10" } = req.query as Record<string, string>;

    const filter: any = {};
    if (course) filter.course = course;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { course: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [tests, total] = await Promise.all([
      SkillTest.find(filter)
        .populate("course", "title")
        .sort("-createdAt")
        .skip(skip)
        .limit(limitNum)
        .lean(),
      SkillTest.countDocuments(filter),
    ]);

    const testIds = tests.map((t: any) => t._id);
    const questionsCountGroup = await SkillQuestion.aggregate([
      { $match: { testId: { $in: testIds } } },
      { $group: { _id: "$testId", count: { $sum: 1 } } }
    ]);

    const countsMap: Record<string, number> = {};
    questionsCountGroup.forEach((g: any) => {
      countsMap[g._id.toString()] = g.count;
    });

    res.json({
      success: true,
      tests: tests.map((t: any) => ({
        ...t,
        _id: t._id.toString(),
        course: t.course?._id?.toString() ?? "",
        courseId: t.course?._id?.toString() ?? "",
        courseName: t.course?.title ?? "Unknown Course",
        questionsCount: countsMap[t._id.toString()] ?? 0,
      })),
      total,
      pages: Math.ceil(total / limitNum),
      page: pageNum,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch skill tests" });
  }
};

export const getSkillTestById = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const [test, questionsCount] = await Promise.all([
      SkillTest.findById(id).populate("course", "title").lean() as any,
      SkillQuestion.countDocuments({ testId: id })
    ]);
    if (!test) { res.status(404).json({ success: false, message: "Test not found" }); return; }

    res.json({
      success: true,
      test: {
        ...test,
        _id: test._id.toString(),
        course: test.course?._id?.toString() ?? "",
        courseId: test.course?._id?.toString() ?? "",
        courseName: test.course?.title ?? "Unknown Course",
        questionsCount,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch skill test" });
  }
};


export const createSkillTest = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const test = await SkillTest.create(req.body);
    const populated = await SkillTest.findById(test._id).populate("course", "title").lean() as any;
    const questionsCount = await SkillQuestion.countDocuments({ testId: test._id });
    
    res.status(201).json({
      success: true,
      message: "Skill test created",
      test: {
        ...populated,
        _id: populated?._id?.toString() ?? "",
        course: populated?.course?._id?.toString() ?? "",
        courseId: populated?.course?._id?.toString() ?? "",
        courseName: populated?.course?.title ?? "Unknown Course",
        questionsCount,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create skill test" });
  }
};

export const updateSkillTest = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const test = await SkillTest.findByIdAndUpdate(id, req.body, { new: true })
      .populate("course", "title")
      .lean() as any;
    
    if (!test) { res.status(404).json({ success: false, message: "Test not found" }); return; }

    const questionsCount = await SkillQuestion.countDocuments({ testId: id });

    res.json({
      success: true,
      message: "Skill test updated",
      test: {
        ...test,
        _id: test._id.toString(),
        course: test.course?._id?.toString() ?? "",
        courseId: test.course?._id?.toString() ?? "",
        courseName: test.course?.title ?? "Unknown Course",
        questionsCount,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update skill test" });
  }
};


export const deleteSkillTest = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const test = await SkillTest.findByIdAndDelete(id);
    if (!test) { res.status(404).json({ success: false, message: "Test not found" }); return; }

    await Promise.all([
      SkillQuestion.deleteMany({ testId: id }),
      SkillResult.deleteMany({ testId: id }),
    ]);

    res.json({ success: true, message: "Skill test deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete skill test" });
  }
};

// ─── Questions ────────────────────────────────────────────────────────────────

export const getTestQuestions = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const questions = await SkillQuestion.find({ testId: id }).sort("createdAt").lean();
    res.json({ success: true, questions: questions.map(serialize) });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch questions" });
  }
};

export const addQuestion = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const question = await SkillQuestion.create({ ...req.body, testId });
    res.status(201).json({ success: true, message: "Question added", question: serialize(question.toObject()) });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to add question" });
  }
};

export const updateQuestion = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { questionId } = req.params;
    const question = await SkillQuestion.findByIdAndUpdate(questionId, req.body, { new: true }).lean();
    if (!question) { res.status(404).json({ success: false, message: "Question not found" }); return; }
    res.json({ success: true, message: "Question updated", question: serialize(question) });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update question" });
  }
};

export const deleteQuestion = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { questionId } = req.params;
    const question = await SkillQuestion.findByIdAndDelete(questionId);
    if (!question) { res.status(404).json({ success: false, message: "Question not found" }); return; }
    res.json({ success: true, message: "Question deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete question" });
  }
};

// ─── Results ──────────────────────────────────────────────────────────────────

export const getTestResults = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const results = await SkillResult.find({ testId: id })
      .populate("studentId", "name email")
      .sort("-createdAt")
      .lean();
    
    res.json({
      success: true,
      results: results.map((r: any) => ({
        ...r,
        _id: r._id.toString(),
        testId: r.testId.toString(),
        studentId: r.studentId?._id?.toString() ?? "",
        studentName: r.studentId?.name ?? "Unknown",
        studentEmail: r.studentId?.email ?? "",
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch results" });
  }
};

// ─── Skill Test Assignment (Admin) ───────────────────────────────────────────

export const assignSkillTest = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { studentId, studentIds, testId } = req.body;
    const idsToAssign: string[] = studentIds || (studentId ? [studentId] : []);

    if (idsToAssign.length === 0 || !testId) {
      res.status(400).json({ success: false, message: "studentId(s) and testId are required" });
      return;
    }

    // Check test
    const test = await SkillTest.findById(testId);
    if (!test) {
      res.status(404).json({ success: false, message: "Skill test not found" });
      return;
    }

    const assignedCount = [];
    const skippedCount = [];

    for (const sid of idsToAssign) {
      // Check student
      const student = await User.findById(sid);
      if (!student || student.userType !== "student") {
        skippedCount.push(sid);
        continue;
      }

      // Check course enrollment
      const isEnrolled = await Enrollment.exists({ courseId: test.course, studentId: sid });
      if (!isEnrolled) {
        skippedCount.push(sid);
        continue;
      }

      // Check if already assigned
      const existingAssignment = await AssignedTest.findOne({ testId, studentId: sid });
      if (existingAssignment) {
        skippedCount.push(sid);
        continue;
      }

      // Create assignment
      await AssignedTest.create({
        testId,
        studentId: sid,
        courseId: test.course,
        status: "Assigned"
      });
      assignedCount.push(sid);
    }

    res.status(201).json({
      success: true,
      message: `Skill test assigned successfully to ${assignedCount.length} students. Skipped ${skippedCount.length}.`,
      assignedCount: assignedCount.length
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to assign skill test" });
  }
};

export const getAssignedTests = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { studentId, retakeRequested } = req.query;

    const filter: any = {};
    if (studentId && studentId !== "undefined" && studentId !== "") {
      filter.studentId = studentId;
    }
    if (retakeRequested === "true") {
      filter.retakeRequested = true;
    }

    if (!filter.studentId && !filter.retakeRequested) {
      res.status(400).json({ success: false, message: "Either studentId or retakeRequested=true is required" });
      return;
    }

    const assignments = await AssignedTest.find(filter)
      .populate("testId")
      .populate("courseId", "title")
      .populate("studentId", "name email")
      .populate("resultId")
      .lean();

    res.json({
      success: true,
      assignments: assignments.map((a: any) => ({
        ...a,
        _id: a._id.toString(),
        testId: a.testId?._id?.toString() ?? "",
        testTitle: a.testId?.title ?? "Unknown Test",
        duration: a.testId?.duration ?? "60 minutes",
        passingScore: a.testId?.passingScore ?? 70,
        courseName: a.courseId?.title ?? "Unknown Course",
        studentName: a.studentId?.name ?? "Unknown Student",
        studentEmail: a.studentId?.email ?? "—",
        result: a.resultId ? {
          ...a.resultId,
          _id: a.resultId._id.toString()
        } : null
      }))
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch assignments" });
  }
};

export const approveRetake = async (req: AuthRequest, res: ExpressResponse): Promise<void> => {
  try {
    const { id } = req.params;

    const assignment = await AssignedTest.findById(id);
    if (!assignment) {
      res.status(404).json({ success: false, message: "Assigned test not found" });
      return;
    }

    if (!assignment.retakeRequested) {
      res.status(400).json({ success: false, message: "Retake is not requested for this test" });
      return;
    }

    // Reset status to Assigned, clear completedAt and resultId, and set retakeRequested to false
    assignment.status = "Assigned";
    assignment.completedAt = undefined;
    assignment.resultId = undefined;
    assignment.retakeRequested = false;
    await assignment.save();

    res.json({
      success: true,
      message: "Retake request approved successfully. The test is now re-assigned."
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to approve retake" });
  }
};
