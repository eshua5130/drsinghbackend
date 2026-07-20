import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../../types";
import Certificate from "../../models/Certificate";
import Enrollment from "../../models/Enrollment";
import Course from "../../models/Course";
import InternshipApplication from "../../models/InternshipApplication";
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
    const completedEnrollments = await Enrollment.find({ status: "Completed" })
      .populate<{ courseId: { _id: mongoose.Types.ObjectId; title: string; type: string; instructor: string } }>("courseId", "title type instructor")
      .populate<{ studentId: { _id: mongoose.Types.ObjectId; name: string; email: string } }>("studentId", "name email")
      .lean();

    const completedInternships = await InternshipApplication.find({ status: "Completed" })
      .populate<{ internshipId: { _id: mongoose.Types.ObjectId; title: string } }>("internshipId", "title")
      .populate<{ studentId: { _id: mongoose.Types.ObjectId; name: string; email: string } }>("studentId", "name email")
      .lean();

    // 2. IDs that already have a certificate
    const issuedCertificates = await Certificate.find({}).select("enrollmentId applicationId").lean();
    
    const issuedEnrollmentIds = new Set(
      issuedCertificates.map((c: any) => c.enrollmentId ? c.enrollmentId.toString() : null).filter(Boolean)
    );
    const issuedApplicationIds = new Set(
      issuedCertificates.map((c: any) => c.applicationId ? c.applicationId.toString() : null).filter(Boolean)
    );

    // 3. Split into pending
    const pendingCourse = completedEnrollments
      .filter((e: any) => !issuedEnrollmentIds.has(e._id.toString()))
      .map((e: any) => ({
        type:          "Course",
        referenceId:   e._id.toString(), // enrollmentId
        studentId:     e.studentId?._id?.toString() ?? "",
        studentName:   e.studentId?.name ?? "Unknown",
        studentEmail:  e.studentId?.email ?? "",
        courseId:      e.courseId?._id?.toString() ?? "",
        courseName:    e.courseId?.title ?? "Unknown Course",
        courseType:    e.courseId?.type ?? "Course",
        instructor:    e.courseId?.instructor ?? "",
        completedAt:   e.updatedAt,
      }));

    const pendingInternship = completedInternships
      .filter((a: any) => !issuedApplicationIds.has(a._id.toString()))
      .map((a: any) => ({
        type:          "Internship",
        referenceId:   a._id.toString(), // applicationId
        studentId:     a.studentId?._id?.toString() ?? "",
        studentName:   a.studentId?.name ?? "Unknown",
        studentEmail:  a.studentId?.email ?? "",
        courseId:      a.internshipId?._id?.toString() ?? "", // we use courseId in frontend table interchangeably
        courseName:    a.internshipId?.title ?? "Unknown Internship",
        courseType:    "Internship",
        instructor:    "N/A",
        completedAt:   a.updatedAt,
      }));

    const pending = [...pendingCourse, ...pendingInternship];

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
        courseId:     c.courseId?._id?.toString() ?? c.internshipId?.toString() ?? "",
        courseName:   c.courseName,
        courseType:   c.referenceType === "Internship" ? "Internship" : (c.courseId?.type || "Course"),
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
    const { referenceId, type, issueDate, validityDate, courseDirector } = req.body;

    // Fallback to enrollmentId if frontend hasn't updated yet
    const targetId = referenceId || req.body.enrollmentId;
    const certType = type || "Course";

    if (!targetId) {
      res.status(400).json({ success: false, message: "referenceId is required" });
      return;
    }

    let studentData: any = null;
    let title = "";
    let courseId = undefined;
    let internshipId = undefined;
    let enrollmentId = undefined;
    let applicationId = undefined;

    if (certType === "Course") {
      const enrollment = await Enrollment.findById(targetId)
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

      const existing = await Certificate.findOne({ enrollmentId: targetId });
      if (existing) {
        res.status(400).json({ success: false, message: "Certificate already issued for this enrollment" });
        return;
      }

      studentData = enrollment.studentId;
      title = (enrollment.courseId as any).title;
      courseId = (enrollment.courseId as any)._id;
      enrollmentId = enrollment._id;
    } else if (certType === "Internship") {
      const application = await InternshipApplication.findById(targetId)
        .populate<{ internshipId: { _id: mongoose.Types.ObjectId; title: string } }>("internshipId", "title")
        .populate<{ studentId: { _id: mongoose.Types.ObjectId; name: string } }>("studentId", "name")
        .lean();

      if (!application) {
        res.status(404).json({ success: false, message: "Application not found" });
        return;
      }
      if (application.status !== "Completed") {
        res.status(400).json({ success: false, message: "Student has not completed this internship" });
        return;
      }

      const existing = await Certificate.findOne({ applicationId: targetId });
      if (existing) {
        res.status(400).json({ success: false, message: "Certificate already issued for this internship" });
        return;
      }

      studentData = application.studentId;
      title = (application.internshipId as any).title;
      internshipId = (application.internshipId as any)._id;
      applicationId = application._id;
    } else {
      res.status(400).json({ success: false, message: "Invalid certificate type" });
      return;
    }

    let certNo = generateCertNo();
    while (await Certificate.exists({ certificateNo: certNo })) {
      certNo = generateCertNo();
    }

    const cert = await Certificate.create({
      referenceType: certType,
      studentId:     studentData._id,
      courseId:      courseId,
      internshipId:  internshipId,
      enrollmentId:  enrollmentId,
      applicationId: applicationId,
      certificateNo: certNo,
      issuedAt:      issueDate ? new Date(issueDate) : new Date(),
      validityDate:  validityDate ? new Date(validityDate) : null,
      courseDirector: courseDirector || "",
      issuedBy:      req.user!.id,
      courseName:    title,
      studentName:   studentData.name,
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
