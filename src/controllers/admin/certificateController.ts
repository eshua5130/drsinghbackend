import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../../types";
import Certificate from "../../models/Certificate";
import Enrollment from "../../models/Enrollment";
import Course from "../../models/Course";
import User from "../../models/User";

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
export const getAdminCertificates = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // 1. All completed enrollments
    const completedEnrollments = await Enrollment.find({ status: "Completed" })
      .populate<{ courseId: { _id: mongoose.Types.ObjectId; title: string; type: string; instructor: string } }>("courseId", "title type instructor")
      .populate<{ studentId: { _id: mongoose.Types.ObjectId; name: string; email: string } }>("studentId", "name email")
      .lean();

    // 2. Enrollment IDs that already have a certificate
    const issuedEnrollmentIds = new Set(
      (await Certificate.find({}).select("enrollmentId").lean()).map((c: any) => c.enrollmentId.toString())
    );

    // 3. Split into pending & issued
    const pending = completedEnrollments
      .filter((e: any) => !issuedEnrollmentIds.has(e._id.toString()))
      .map((e: any) => ({
        enrollmentId:  e._id.toString(),
        studentId:     e.studentId?._id?.toString() ?? "",
        studentName:   e.studentId?.name ?? "Unknown",
        studentEmail:  e.studentId?.email ?? "",
        courseId:      e.courseId?._id?.toString() ?? "",
        courseName:    e.courseId?.title ?? "Unknown Course",
        courseType:    e.courseId?.type ?? "Course",
        instructor:    e.courseId?.instructor ?? "",
        completedAt:   e.updatedAt,
        progress:      e.progress,
      }));

    const issued = await Certificate.find({})
      .populate("studentId", "name email")
      .populate("courseId", "title type")
      .populate("issuedBy", "name")
      .lean();

    res.json({
      success: true,
      pending,
      issued: issued.map((c: any) => ({
        _id:          c._id.toString(),
        certificateNo: c.certificateNo,
        studentId:    c.studentId?._id?.toString() ?? "",
        studentName:  c.studentId?.name ?? c.studentName,
        studentEmail: c.studentId?.email ?? "",
        courseId:     c.courseId?._id?.toString() ?? "",
        courseName:   c.courseId?.title ?? c.courseName,
        courseType:   c.courseId?.type ?? "Course",
        issuedAt:     c.issuedAt,
        validityDate: c.validityDate,
        courseDirector: c.courseDirector,
        issuedBy:     c.issuedBy?.name ?? "Admin",
        score:        c.score,
        grade:        c.grade,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to fetch certificates" });
  }
};

// ─── POST /admin/certificates/issue ─────────────────────────────────────────
export const issueCertificate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { enrollmentId, issueDate, validityDate, courseDirector } = req.body;

    if (!enrollmentId) {
      res.status(400).json({ success: false, message: "enrollmentId is required" });
      return;
    }

    // Check enrollment exists and is completed
    const enrollment = await Enrollment.findById(enrollmentId)
      .populate<{ courseId: { _id: mongoose.Types.ObjectId; title: string } }>("courseId", "title")
      .populate<{ studentId: { _id: mongoose.Types.ObjectId; name: string } }>("studentId", "name")
      .lean();

    if (!enrollment) {
      res.status(404).json({ success: false, message: "Enrollment not found" });
      return;
    }

    if (enrollment.status !== "Completed") {
      res.status(400).json({ success: false, message: "Student has not completed this course" });
      return;
    }

    // Check not already issued
    const existing = await Certificate.findOne({ enrollmentId });
    if (existing) {
      res.status(400).json({ success: false, message: "Certificate already issued for this enrollment" });
      return;
    }

    const course   = enrollment.courseId as any;
    const student  = enrollment.studentId as any;

    // Generate unique cert number (retry on collision)
    let certNo = generateCertNo();
    while (await Certificate.exists({ certificateNo: certNo })) {
      certNo = generateCertNo();
    }

    const cert = await Certificate.create({
      studentId:     student._id,
      courseId:      course._id,
      enrollmentId:  enrollment._id,
      certificateNo: certNo,
      issuedAt:      issueDate ? new Date(issueDate) : new Date(),
      validityDate:  validityDate ? new Date(validityDate) : null,
      courseDirector: courseDirector || "",
      issuedBy:      req.user!.id,
      courseName:    course.title,
      studentName:   student.name,
    });

    res.status(201).json({
      success: true,
      message: "Certificate issued successfully",
      certificate: {
        _id:           cert._id.toString(),
        certificateNo: cert.certificateNo,
        issuedAt:      cert.issuedAt,
        validityDate:  cert.validityDate,
        courseDirector: cert.courseDirector,
        studentName:   cert.studentName,
        courseName:    cert.courseName,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to issue certificate" });
  }
};

// ─── DELETE /admin/certificates/:id  (revoke) ───────────────────────────────
export const revokeCertificate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const cert = await Certificate.findByIdAndDelete(id);
    if (!cert) {
      res.status(404).json({ success: false, message: "Certificate not found" });
      return;
    }
    res.json({ success: true, message: "Certificate revoked successfully" });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || "Failed to revoke certificate" });
  }
};
