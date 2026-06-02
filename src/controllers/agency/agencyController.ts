import { Response } from "express";
import AgencyProfile from "../../models/AgencyProfile";
import Job from "../../models/Job";
import JobApplication from "../../models/JobApplication";
import User from "../../models/User";
import Notification from "../../models/Notification";
import { AuthRequest } from "../../types";

// GET /api/agency/profile
export const getAgencyProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).lean();
    res.json({ success: true, profile });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch profile" });
  }
};

// POST /api/agency/profile  — create or update (upsert)
export const upsertAgencyProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      companyName, industry, size, foundedYear, website, email, phone,
      address, city, state, pincode, description, missionStatement,
      visionStatement, gstNumber, panNumber,
    } = req.body;

    if (!companyName) {
      res.status(400).json({ success: false, message: "Company name is required" });
      return;
    }

    const profile = await AgencyProfile.findOneAndUpdate(
      { user: req.user!.id },
      {
        user: req.user!.id,
        companyName, industry, size, foundedYear, website, email, phone,
        address, city, state, pincode, description, missionStatement,
        visionStatement, gstNumber, panNumber,
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ success: true, message: "Profile saved successfully", profile });
  } catch {
    res.status(500).json({ success: false, message: "Failed to save profile" });
  }
};

// GET /api/agency/stats
export const getAgencyStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.json({ success: true, stats: { activeJobs: 0, totalApplications: 0, totalViews: 0, avgApplications: 0 } });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const orgId = profile._id;
    const [activeJobs, allJobs] = await Promise.all([
      Job.countDocuments({ organization: orgId, status: "Active" }),
      Job.find({ organization: orgId }).select("applications views").lean(),
    ]);

    const totalApplications = directJobpost ? allJobs.reduce((s, j) => s + (j.applications ?? 0), 0) : 0;
    const totalViews = directJobpost ? allJobs.reduce((s, j) => s + (j.views ?? 0), 0) : 0;
    const avgApplications = directJobpost && allJobs.length > 0 ? Math.round(totalApplications / allJobs.length) : 0;

    res.json({ success: true, stats: { activeJobs, totalApplications, totalViews, avgApplications }, directJobpost });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch stats" });
  }
};

// GET /api/agency/jobs
export const getAgencyJobs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.json({ success: true, jobs: [], total: 0 });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const {
      search, status, department,
      page = "1", limit = "10", sort = "-createdAt",
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { organization: profile._id };
    if (status) filter.status = status;
    if (department) filter.department = department;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Job.countDocuments(filter),
    ]);

    const mappedJobs = jobs.map((j) => {
      const mapped = { ...j, _id: j._id.toString() };
      if (!directJobpost) {
        mapped.applications = 0;
        mapped.views = 0;
      }
      return mapped;
    });

    res.json({
      success: true,
      jobs: mappedJobs,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      directJobpost,
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch jobs" });
  }
};

// GET /api/agency/jobs/:id
export const getAgencyJobById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.status(403).json({ success: false, message: "Profile not found" });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const job = await Job.findOne({ _id: req.params.id, organization: profile._id }).lean();
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }

    const responseJob = { ...job, _id: job._id.toString() };
    if (!directJobpost) {
      responseJob.applications = 0;
      responseJob.views = 0;
    }

    res.json({
      success: true,
      job: responseJob,
      directJobpost,
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch job details" });
  }
};

// POST /api/agency/jobs
export const createAgencyJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).lean();
    if (!profile) {
      res.status(403).json({ success: false, message: "Complete your company profile before posting a job" });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const {
      title, location, salary, jobType, category, department, description, requirements,
      responsibilities, niceToHave, skills, benefits, workMode, employmentLevel,
      experience, education, status,
    } = req.body;

    if (!title || !location || !jobType || !category || !description || !requirements) {
      res.status(400).json({ success: false, message: "Required fields missing" });
      return;
    }

    let finalStatus = status || "Active";
    if (!directJobpost && finalStatus === "Active") {
      finalStatus = "Pending";
    }

    const job = await Job.create({
      title,
      company: profile.companyName,
      location,
      salary: salary || "",
      jobType,
      category,
      department,
      description,
      requirements,
      responsibilities,
      niceToHave,
      skills: skills ? (Array.isArray(skills) ? skills : skills.split(",").map((s: string) => s.trim()).filter(Boolean)) : [],
      benefits,
      workMode,
      employmentLevel,
      experience,
      education,
      status: finalStatus,
      postedBy: req.user!.id,
      organization: profile._id,
      isDirectPost: directJobpost,   // flag so jobseekers can see company info
    });

    res.status(201).json({
      success: true,
      message: "Job posted successfully",
      job: { ...job.toObject(), _id: job._id.toString() },
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to create job" });
  }
};

// PUT /api/agency/jobs/:id
export const updateAgencyJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.status(403).json({ success: false, message: "Profile not found" });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const updates = { ...req.body };
    if (updates.status === "Active" && !directJobpost) {
      updates.status = "Pending";
    }

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, organization: profile._id },
      updates,
      { new: true, runValidators: true }
    ).lean();

    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }

    res.json({ success: true, message: "Job updated successfully", job: { ...job, _id: job._id.toString() } });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update job" });
  }
};

// DELETE /api/agency/jobs/:id
export const deleteAgencyJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.status(403).json({ success: false, message: "Profile not found" });
      return;
    }

    const job = await Job.findOneAndDelete({ _id: req.params.id, organization: profile._id });
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }

    await JobApplication.deleteMany({ jobId: req.params.id });
    res.json({ success: true, message: "Job deleted successfully" });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete job" });
  }
};

// GET /api/agency/jobs/:id/applications
export const getAgencyJobApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const profile = await AgencyProfile.findOne({ user: req.user!.id }).select("_id").lean();
    if (!profile) {
      res.status(403).json({ success: false, message: "Profile not found" });
      return;
    }

    const dbUser = await User.findById(req.user!.id).select("directJobpost").lean();
    const directJobpost = dbUser?.directJobpost ?? false;

    const job = await Job.findOne({ _id: req.params.id, organization: profile._id }).lean();
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }

    if (!directJobpost) {
      res.json({
        success: true,
        job: { ...job, _id: job._id.toString(), applications: 0, views: 0 },
        applications: [],
        total: 0,
        directJobpost,
      });
      return;
    }

    const { search, status } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { jobId: req.params.id };
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { applicantName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const applications = await JobApplication.find(filter).sort("-appliedDate").lean();
    res.json({
      success: true,
      job: { ...job, _id: job._id.toString() },
      applications: applications.map((a) => ({ ...a, _id: a._id.toString(), jobId: a.jobId.toString() })),
      total: applications.length,
      directJobpost,
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch applications" });
  }
};

// PATCH /api/agency/jobs/:id/applications/:appId/status
export const updateAgencyApplicationStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.body;
    if (!["New", "Shortlisted", "Rejected"].includes(status)) {
      res.status(400).json({ success: false, message: "Invalid status" });
      return;
    }

    const application = await JobApplication.findByIdAndUpdate(
      req.params.appId,
      { status },
      { new: true }
    ).lean();

    if (!application) {
      res.status(404).json({ success: false, message: "Application not found" });
      return;
    }

    // Trigger notification for the jobseeker
    if (application.userId) {
      try {
        const type = status === "Rejected" ? "received" : "update";
        const title = status === "Rejected" ? "Application Update" : "Application Shortlisted";
        const description = status === "Rejected"
          ? `Your application for ${application.role} was rejected.`
          : `Congratulations! Your application for ${application.role} has been shortlisted.`;

        await Notification.create({
          recipient: application.userId,
          type,
          title,
          description,
        });
      } catch (err) {
        console.error("Failed to create agency status update notification:", err);
      }
    }

    res.json({ success: true, message: "Application status updated", application: { ...application, _id: application._id.toString() } });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update application status" });
  }
};
