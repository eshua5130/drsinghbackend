"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.approveRetake = exports.getAssignedTests = exports.assignSkillTest = exports.getTestResults = exports.deleteQuestion = exports.updateQuestion = exports.addQuestion = exports.getTestQuestions = exports.deleteSkillTest = exports.updateSkillTest = exports.createSkillTest = exports.getSkillTestById = exports.getSkillTests = exports.getSkillStats = void 0;
const SkillTest_1 = __importDefault(require("../../models/SkillTest"));
const SkillQuestion_1 = __importDefault(require("../../models/SkillQuestion"));
const SkillResult_1 = __importDefault(require("../../models/SkillResult"));
const AssignedTest_1 = __importDefault(require("../../models/AssignedTest"));
const User_1 = __importDefault(require("../../models/User"));
const Enrollment_1 = __importDefault(require("../../models/Enrollment"));
const serialize = (doc) => ({ ...doc, _id: doc._id.toString() });
// ─── Stats ────────────────────────────────────────────────────────────────────
const getSkillStats = async (_req, res) => {
    try {
        const [totalTests, activeTests, totalAttempts, avgResult] = await Promise.all([
            SkillTest_1.default.countDocuments(),
            SkillTest_1.default.countDocuments({ status: "Active" }),
            SkillResult_1.default.countDocuments(),
            SkillResult_1.default.aggregate([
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch skill stats" });
    }
};
exports.getSkillStats = getSkillStats;
// ─── Skill Test CRUD ──────────────────────────────────────────────────────────
const getSkillTests = async (req, res) => {
    try {
        const { search, course, status, page = "1", limit = "10" } = req.query;
        const filter = {};
        if (course)
            filter.course = course;
        if (status)
            filter.status = status;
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
            SkillTest_1.default.find(filter)
                .populate("course", "title")
                .sort("-createdAt")
                .skip(skip)
                .limit(limitNum)
                .lean(),
            SkillTest_1.default.countDocuments(filter),
        ]);
        const testIds = tests.map((t) => t._id);
        const questionsCountGroup = await SkillQuestion_1.default.aggregate([
            { $match: { testId: { $in: testIds } } },
            { $group: { _id: "$testId", count: { $sum: 1 } } }
        ]);
        const countsMap = {};
        questionsCountGroup.forEach((g) => {
            countsMap[g._id.toString()] = g.count;
        });
        res.json({
            success: true,
            tests: tests.map((t) => ({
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch skill tests" });
    }
};
exports.getSkillTests = getSkillTests;
const getSkillTestById = async (req, res) => {
    try {
        const { id } = req.params;
        const [test, questionsCount] = await Promise.all([
            SkillTest_1.default.findById(id).populate("course", "title").lean(),
            SkillQuestion_1.default.countDocuments({ testId: id })
        ]);
        if (!test) {
            res.status(404).json({ success: false, message: "Test not found" });
            return;
        }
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch skill test" });
    }
};
exports.getSkillTestById = getSkillTestById;
const createSkillTest = async (req, res) => {
    try {
        const test = await SkillTest_1.default.create(req.body);
        const populated = await SkillTest_1.default.findById(test._id).populate("course", "title").lean();
        const questionsCount = await SkillQuestion_1.default.countDocuments({ testId: test._id });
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to create skill test" });
    }
};
exports.createSkillTest = createSkillTest;
const updateSkillTest = async (req, res) => {
    try {
        const { id } = req.params;
        const test = await SkillTest_1.default.findByIdAndUpdate(id, req.body, { new: true })
            .populate("course", "title")
            .lean();
        if (!test) {
            res.status(404).json({ success: false, message: "Test not found" });
            return;
        }
        const questionsCount = await SkillQuestion_1.default.countDocuments({ testId: id });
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to update skill test" });
    }
};
exports.updateSkillTest = updateSkillTest;
const deleteSkillTest = async (req, res) => {
    try {
        const { id } = req.params;
        const test = await SkillTest_1.default.findByIdAndDelete(id);
        if (!test) {
            res.status(404).json({ success: false, message: "Test not found" });
            return;
        }
        await Promise.all([
            SkillQuestion_1.default.deleteMany({ testId: id }),
            SkillResult_1.default.deleteMany({ testId: id }),
        ]);
        res.json({ success: true, message: "Skill test deleted" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to delete skill test" });
    }
};
exports.deleteSkillTest = deleteSkillTest;
// ─── Questions ────────────────────────────────────────────────────────────────
const getTestQuestions = async (req, res) => {
    try {
        const { id } = req.params;
        const questions = await SkillQuestion_1.default.find({ testId: id }).sort("createdAt").lean();
        res.json({ success: true, questions: questions.map(serialize) });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch questions" });
    }
};
exports.getTestQuestions = getTestQuestions;
const addQuestion = async (req, res) => {
    try {
        const { id: testId } = req.params;
        const question = await SkillQuestion_1.default.create({ ...req.body, testId });
        res.status(201).json({ success: true, message: "Question added", question: serialize(question.toObject()) });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to add question" });
    }
};
exports.addQuestion = addQuestion;
const updateQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;
        const question = await SkillQuestion_1.default.findByIdAndUpdate(questionId, req.body, { new: true }).lean();
        if (!question) {
            res.status(404).json({ success: false, message: "Question not found" });
            return;
        }
        res.json({ success: true, message: "Question updated", question: serialize(question) });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to update question" });
    }
};
exports.updateQuestion = updateQuestion;
const deleteQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;
        const question = await SkillQuestion_1.default.findByIdAndDelete(questionId);
        if (!question) {
            res.status(404).json({ success: false, message: "Question not found" });
            return;
        }
        res.json({ success: true, message: "Question deleted" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to delete question" });
    }
};
exports.deleteQuestion = deleteQuestion;
// ─── Results ──────────────────────────────────────────────────────────────────
const getTestResults = async (req, res) => {
    try {
        const { id } = req.params;
        const results = await SkillResult_1.default.find({ testId: id })
            .populate("studentId", "name email")
            .sort("-createdAt")
            .lean();
        res.json({
            success: true,
            results: results.map((r) => ({
                ...r,
                _id: r._id.toString(),
                testId: r.testId.toString(),
                studentId: r.studentId?._id?.toString() ?? "",
                studentName: r.studentId?.name ?? "Unknown",
                studentEmail: r.studentId?.email ?? "",
            }))
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: "Failed to fetch results" });
    }
};
exports.getTestResults = getTestResults;
// ─── Skill Test Assignment (Admin) ───────────────────────────────────────────
const assignSkillTest = async (req, res) => {
    try {
        const { studentId, studentIds, testId } = req.body;
        const idsToAssign = studentIds || (studentId ? [studentId] : []);
        if (idsToAssign.length === 0 || !testId) {
            res.status(400).json({ success: false, message: "studentId(s) and testId are required" });
            return;
        }
        // Check test
        const test = await SkillTest_1.default.findById(testId);
        if (!test) {
            res.status(404).json({ success: false, message: "Skill test not found" });
            return;
        }
        const assignedCount = [];
        const skippedCount = [];
        for (const sid of idsToAssign) {
            // Check student
            const student = await User_1.default.findById(sid);
            if (!student || student.userType !== "student") {
                skippedCount.push(sid);
                continue;
            }
            // Check course enrollment
            const isEnrolled = await Enrollment_1.default.exists({ courseId: test.course, studentId: sid });
            if (!isEnrolled) {
                skippedCount.push(sid);
                continue;
            }
            // Check if already assigned
            const existingAssignment = await AssignedTest_1.default.findOne({ testId, studentId: sid });
            if (existingAssignment) {
                skippedCount.push(sid);
                continue;
            }
            // Create assignment
            await AssignedTest_1.default.create({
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to assign skill test" });
    }
};
exports.assignSkillTest = assignSkillTest;
const getAssignedTests = async (req, res) => {
    try {
        const { studentId, retakeRequested } = req.query;
        const filter = {};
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
        const assignments = await AssignedTest_1.default.find(filter)
            .populate("testId")
            .populate("courseId", "title")
            .populate("studentId", "name email")
            .populate("resultId")
            .lean();
        res.json({
            success: true,
            assignments: assignments.map((a) => ({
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch assignments" });
    }
};
exports.getAssignedTests = getAssignedTests;
const approveRetake = async (req, res) => {
    try {
        const { id } = req.params;
        const assignment = await AssignedTest_1.default.findById(id);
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
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to approve retake" });
    }
};
exports.approveRetake = approveRetake;
//# sourceMappingURL=skillController.js.map