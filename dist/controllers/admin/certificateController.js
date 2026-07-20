"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.revokeCertificate = exports.issueCertificate = exports.getAdminCertificates = void 0;
const Certificate_1 = __importDefault(require("../../models/Certificate"));
const Enrollment_1 = __importDefault(require("../../models/Enrollment"));
const InternshipApplication_1 = __importDefault(require("../../models/InternshipApplication"));
// ─── Helper: generate unique cert number ─────────────────────────────────────
const generateCertNo = () => {
    const year = new Date().getFullYear();
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `SDTECH-${year}-${rand}`;
};
// ─── GET /admin/certificates ─────────────────────────────────────────────────
// Returns:
//   pending: completed enrollments that don't yet have a certificate
//   issued:  all issued certificates
const getAdminCertificates = async (req, res) => {
    try {
        const completedEnrollments = await Enrollment_1.default.find({ status: "Completed" })
            .populate("courseId", "title type instructor")
            .populate("studentId", "name email")
            .lean();
        const completedInternships = await InternshipApplication_1.default.find({ status: "Completed" })
            .populate("internshipId", "title")
            .populate("studentId", "name email")
            .lean();
        // 2. IDs that already have a certificate
        const issuedCertificates = await Certificate_1.default.find({}).select("enrollmentId applicationId").lean();
        const issuedEnrollmentIds = new Set(issuedCertificates.map((c) => c.enrollmentId ? c.enrollmentId.toString() : null).filter(Boolean));
        const issuedApplicationIds = new Set(issuedCertificates.map((c) => c.applicationId ? c.applicationId.toString() : null).filter(Boolean));
        // 3. Split into pending
        const pendingCourse = completedEnrollments
            .filter((e) => !issuedEnrollmentIds.has(e._id.toString()))
            .map((e) => ({
            type: "Course",
            referenceId: e._id.toString(), // enrollmentId
            studentId: e.studentId?._id?.toString() ?? "",
            studentName: e.studentId?.name ?? "Unknown",
            studentEmail: e.studentId?.email ?? "",
            courseId: e.courseId?._id?.toString() ?? "",
            courseName: e.courseId?.title ?? "Unknown Course",
            courseType: e.courseId?.type ?? "Course",
            instructor: e.courseId?.instructor ?? "",
            completedAt: e.updatedAt,
        }));
        const pendingInternship = completedInternships
            .filter((a) => !issuedApplicationIds.has(a._id.toString()))
            .map((a) => ({
            type: "Internship",
            referenceId: a._id.toString(), // applicationId
            studentId: a.studentId?._id?.toString() ?? "",
            studentName: a.studentId?.name ?? "Unknown",
            studentEmail: a.studentId?.email ?? "",
            courseId: a.internshipId?._id?.toString() ?? "", // we use courseId in frontend table interchangeably
            courseName: a.internshipId?.title ?? "Unknown Internship",
            courseType: "Internship",
            instructor: "N/A",
            completedAt: a.updatedAt,
        }));
        const pending = [...pendingCourse, ...pendingInternship];
        const issued = await Certificate_1.default.find({})
            .populate("studentId", "name email")
            .populate("courseId", "title type")
            .populate("issuedBy", "name")
            .lean();
        res.json({
            success: true,
            pending,
            issued: issued.map((c) => ({
                _id: c._id.toString(),
                certificateNo: c.certificateNo,
                studentId: c.studentId?._id?.toString() ?? "",
                studentName: c.studentId?.name ?? c.studentName,
                studentEmail: c.studentId?.email ?? "",
                courseId: c.courseId?._id?.toString() ?? c.internshipId?.toString() ?? "",
                courseName: c.courseName,
                courseType: c.referenceType === "Internship" ? "Internship" : (c.courseId?.type || "Course"),
                issuedAt: c.issuedAt,
                validityDate: c.validityDate,
                courseDirector: c.courseDirector,
                issuedBy: c.issuedBy?.name ?? "Admin",
                score: c.score,
                grade: c.grade,
            })),
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to fetch certificates" });
    }
};
exports.getAdminCertificates = getAdminCertificates;
// ─── POST /admin/certificates/issue ─────────────────────────────────────────
const issueCertificate = async (req, res) => {
    try {
        const { referenceId, type, issueDate, validityDate, courseDirector } = req.body;
        // Fallback to enrollmentId if frontend hasn't updated yet
        const targetId = referenceId || req.body.enrollmentId;
        const certType = type || "Course";
        if (!targetId) {
            res.status(400).json({ success: false, message: "referenceId is required" });
            return;
        }
        let studentData = null;
        let title = "";
        let courseId = undefined;
        let internshipId = undefined;
        let enrollmentId = undefined;
        let applicationId = undefined;
        if (certType === "Course") {
            const enrollment = await Enrollment_1.default.findById(targetId)
                .populate("courseId", "title")
                .populate("studentId", "name")
                .lean();
            if (!enrollment) {
                res.status(404).json({ success: false, message: "Enrollment not found" });
                return;
            }
            if (enrollment.status !== "Completed") {
                res.status(400).json({ success: false, message: "Student has not completed this course" });
                return;
            }
            const existing = await Certificate_1.default.findOne({ enrollmentId: targetId });
            if (existing) {
                res.status(400).json({ success: false, message: "Certificate already issued for this enrollment" });
                return;
            }
            studentData = enrollment.studentId;
            title = enrollment.courseId.title;
            courseId = enrollment.courseId._id;
            enrollmentId = enrollment._id;
        }
        else if (certType === "Internship") {
            const application = await InternshipApplication_1.default.findById(targetId)
                .populate("internshipId", "title")
                .populate("studentId", "name")
                .lean();
            if (!application) {
                res.status(404).json({ success: false, message: "Application not found" });
                return;
            }
            if (application.status !== "Completed") {
                res.status(400).json({ success: false, message: "Student has not completed this internship" });
                return;
            }
            const existing = await Certificate_1.default.findOne({ applicationId: targetId });
            if (existing) {
                res.status(400).json({ success: false, message: "Certificate already issued for this internship" });
                return;
            }
            studentData = application.studentId;
            title = application.internshipId.title;
            internshipId = application.internshipId._id;
            applicationId = application._id;
        }
        else {
            res.status(400).json({ success: false, message: "Invalid certificate type" });
            return;
        }
        let certNo = generateCertNo();
        while (await Certificate_1.default.exists({ certificateNo: certNo })) {
            certNo = generateCertNo();
        }
        const cert = await Certificate_1.default.create({
            referenceType: certType,
            studentId: studentData._id,
            courseId: courseId,
            internshipId: internshipId,
            enrollmentId: enrollmentId,
            applicationId: applicationId,
            certificateNo: certNo,
            issuedAt: issueDate ? new Date(issueDate) : new Date(),
            validityDate: validityDate ? new Date(validityDate) : null,
            courseDirector: courseDirector || "",
            issuedBy: req.user.id,
            courseName: title,
            studentName: studentData.name,
        });
        res.status(201).json({
            success: true,
            message: "Certificate issued successfully",
            certificate: {
                _id: cert._id.toString(),
                certificateNo: cert.certificateNo,
                issuedAt: cert.issuedAt,
                validityDate: cert.validityDate,
                courseDirector: cert.courseDirector,
                studentName: cert.studentName,
                courseName: cert.courseName,
            },
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to issue certificate" });
    }
};
exports.issueCertificate = issueCertificate;
// ─── DELETE /admin/certificates/:id  (revoke) ───────────────────────────────
const revokeCertificate = async (req, res) => {
    try {
        const { id } = req.params;
        const cert = await Certificate_1.default.findByIdAndDelete(id);
        if (!cert) {
            res.status(404).json({ success: false, message: "Certificate not found" });
            return;
        }
        res.json({ success: true, message: "Certificate revoked successfully" });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message || "Failed to revoke certificate" });
    }
};
exports.revokeCertificate = revokeCertificate;
//# sourceMappingURL=certificateController.js.map