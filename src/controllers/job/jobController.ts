import { Response } from "express";
import Job, { formatExperience } from "../../models/Job";
import JobApplication from "../../models/JobApplication";
import Notification from "../../models/Notification";
import { AuthRequest } from "../../types";
import { matchCandidatesForJob, scoreCandidate } from "../../utils/matchingEngine";


// ─── GET /admin/jobs/stats ─────────────────────────────────────────────────────
export const getJobStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const now           = new Date();
    const startOfMonth  = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalJobs, activeJobs, totalApplications, closedThisMonth, pendingJobs] =
      await Promise.all([
        Job.countDocuments(),
        Job.countDocuments({ status: "Active" }),
        JobApplication.countDocuments({ applicationSource: { $ne: "auto-matched" } }),
        Job.countDocuments({ status: "Closed", updatedAt: { $gte: startOfMonth } }),
        Job.countDocuments({ status: "Pending" }),
      ]);

    res.json({
      success: true,
      stats: { totalJobs, activeJobs, totalApplications, closedThisMonth, pendingJobs },
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch job stats" });
  }
};

// ─── GET /admin/jobs ───────────────────────────────────────────────────────────
export const getJobs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      search,
      category,
      status,
      page  = "1",
      limit = "10",
      sort  = "-createdAt",
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};
    if (status)   filter.status   = status;
    if (category) filter.category = category;
    if (req.query.isFeatured) filter.isFeatured = req.query.isFeatured === "true";
    if (search) {
      filter.$or = [
        { title:    { $regex: search, $options: "i" } },
        { company:  { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
      Job.countDocuments(filter),
    ]);

    // Attach matched candidate counts per job (min 50% match score)
    const jobIds = jobs.map(j => j._id);
    const matchCounts = await JobApplication.aggregate([
      { $match: { jobId: { $in: jobIds }, applicationSource: "auto-matched", matchPercentage: { $gte: 50 } } },
      { $group: { _id: "$jobId", count: { $sum: 1 } } },
    ]);
    const matchCountMap: Record<string, number> = {};
    for (const mc of matchCounts) {
      matchCountMap[mc._id.toString()] = mc.count;
    }

    res.json({
      success: true,
      jobs: jobs.map(j => ({
        ...j,
        _id: j._id.toString(),
        matchedCount: matchCountMap[j._id.toString()] ?? 0,
      })),
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch jobs" });
  }
};

// ─── POST /admin/jobs ──────────────────────────────────────────────────────────
export const createJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      title, company, location, salary, jobType, category, description, requirements,
      responsibilities, niceToHave, skills, benefits, status, workMode,
      employmentLevel, minExperience, maxExperience, education, isFeatured,
      medicalOwnership, medicalFacilityType, medicalAcademicStatus,
      placementLocation, country
    } = req.body;

    if (!title || !company || !location || !jobType || !category || !description || !requirements) {
      res.status(400).json({ success: false, message: "Required fields missing" });
      return;
    }

    const minExp = minExperience !== undefined ? Number(minExperience) : 0;
    const maxExp = maxExperience !== undefined ? Number(maxExperience) : 0;
    const computedExperience = formatExperience(minExp, maxExp);

    const job = await Job.create({
      title, company, location, salary: salary || "", jobType, category, description,
      requirements, responsibilities, niceToHave, skills, benefits, workMode,
      employmentLevel, minExperience: minExp, maxExperience: maxExp, experience: computedExperience, education,
      status: status || "Draft",
      isDirectPost: false,
      isFeatured: !!isFeatured,
      placementLocation: placementLocation || "Institution",
      country: country || "India",
      medicalOwnership: medicalOwnership || undefined,
      medicalFacilityType: medicalFacilityType || undefined,
      medicalAcademicStatus: medicalAcademicStatus || undefined,
    });

    res.status(201).json({
      success: true,
      message: "Job created successfully",
      job: { ...job.toObject(), _id: job._id.toString() },
    });
  } catch (error: any) {
    console.error("Create job error:", error);
    res.status(500).json({ success: false, message: "Failed to create job" });
  }
};

// ─── PUT /admin/jobs/:id ───────────────────────────────────────────────────────
export const updateJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    if (updates.minExperience !== undefined && updates.maxExperience !== undefined) {
      const minExp = Number(updates.minExperience) || 0;
      const maxExp = Number(updates.maxExperience) || 0;
      updates.experience = formatExperience(minExp, maxExp);
    }

    const job = await Job.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }

    res.json({
      success: true,
      message: "Job updated successfully",
      job: { ...job, _id: job._id.toString() },
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update job" });
  }
};

// ─── DELETE /admin/jobs/:id ────────────────────────────────────────────────────
export const deleteJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await Job.findByIdAndDelete(id);
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }
    await JobApplication.deleteMany({ jobId: id });
    res.json({ success: true, message: "Job deleted successfully" });
  } catch {
    res.status(500).json({ success: false, message: "Failed to delete job" });
  }
};

// ─── PATCH /admin/jobs/:id/approve ────────────────────────────────────────────
/**
 * Admin approves a Pending job:
 * 1. Sets status → Active
 * 2. Runs auto-matching against all registered jobseekers
 * 3. Stores matched candidates as JobApplication records with source="auto-matched"
 */
export const approveJob = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const job = await Job.findById(id);
    if (!job) {
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }
    if (job.status !== "Pending") {
      res.status(400).json({ success: false, message: "Only Pending jobs can be approved" });
      return;
    }

    // Set job to Active
    job.status = "Active";
    await job.save();

    // Run auto-matching
    const matches = await matchCandidatesForJob(job, 50);

    // Remove old auto-matched records for this job (in case of re-run)
    await JobApplication.deleteMany({ jobId: id, applicationSource: "auto-matched" });

    // Store matched candidates (excluding those who have already manually applied)
    if (matches.length > 0) {
      const manualApps = await JobApplication.find({
        jobId: id,
        applicationSource: { $ne: "auto-matched" }
      }).lean();

      const manualUserIds = new Set(manualApps.map(a => a.userId?.toString()).filter(Boolean));
      const manualEmails = new Set(manualApps.map(a => a.email?.toLowerCase().trim()).filter(Boolean));

      const filteredMatches = matches.filter(m => {
        const uId = m.userId?.toString();
        const email = m.email?.toLowerCase().trim();
        return !manualUserIds.has(uId) && !manualEmails.has(email);
      });

      if (filteredMatches.length > 0) {
        const docs = filteredMatches.map(m => ({
          jobId:             job._id,
          userId:            m.userId || undefined,
          profileId:         m.profileId || undefined,
          applicantName:     m.applicantName,
          email:             m.email,
          phone:             m.phone,
          role:              "",
          skills:            m.skills,
          status:            "New" as const,
          applicationSource: "auto-matched" as const,
          matchPercentage:   m.matchPercentage,
          appliedDate:       new Date(),
        }));
        await JobApplication.insertMany(docs);
      }
    }

    res.json({
      success: true,
      message: `Job approved and published. ${matches.length} candidates auto-matched.`,
      job: { ...job.toObject(), _id: job._id.toString() },
      matchedCount: matches.length,
    });
  } catch (err) {
    console.error("approveJob error:", err);
    res.status(500).json({ success: false, message: "Failed to approve job" });
  }
};

// ─── GET /admin/jobs/:id/applications ─────────────────────────────────────────
/**
 * Returns:
 *   - applications: jobseekers who manually applied
 *   - matchedCandidates: auto-shortlisted with match % and skill breakdown
 */
export const getApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { search, status } = req.query as Record<string, string>;

    console.log(`[getApplications] Requested jobId: ${id}`);
    console.log(`[getApplications] req.query:`, req.query);

    // Cast explicitly to mongoose ObjectId
    const mongoose = require("mongoose");
    const jobIdObj = new mongoose.Types.ObjectId(id);

    const job = await Job.findById(id).lean();
    if (!job) {
      console.log(`[getApplications] Job not found in DB for ID: ${id}`);
      res.status(404).json({ success: false, message: "Job not found" });
      return;
    }
    // ── SYNC Auto-matched candidates before returning ──
    if (job.status === "Active") {
      try {
        console.log("[getApplications] Syncing auto-matches dynamically...");
        const matches = await matchCandidatesForJob(job as any, 0); // changed to 0 for debugging
        console.log(`[getApplications] Total matches from matchCandidatesForJob: ${matches.length}`);
        const manualApps = await JobApplication.find({ jobId: jobIdObj, applicationSource: { $ne: "auto-matched" } }).lean();
        const manualUserIds = new Set(manualApps.map(a => a.userId?.toString()).filter(Boolean));
        const manualEmails = new Set(manualApps.map(a => a.email?.toLowerCase().trim()).filter(Boolean));

        const filteredMatches = matches.filter(m => {
          const uId = m.userId?.toString();
          const email = m.email?.toLowerCase().trim();
          return !manualUserIds.has(uId) && !manualEmails.has(email);
        });
        console.log(`[getApplications] Filtered matches: ${filteredMatches.length}`);

        const existingAutoMatched = await JobApplication.find({ jobId: jobIdObj, applicationSource: "auto-matched" }).lean();
        const existingMap = new Map(existingAutoMatched.map(a => [a.userId?.toString(), a]));

        const docsToInsert = [];
        for (const m of filteredMatches) {
          const uIdStr = m.userId?.toString() ?? "";
          const existing = existingMap.get(uIdStr);
          if (existing) {
            if (existing.matchPercentage !== m.matchPercentage) {
              await JobApplication.findByIdAndUpdate(existing._id, { matchPercentage: m.matchPercentage, skills: m.skills });
            }
            existingMap.delete(uIdStr);
          } else {
            docsToInsert.push({
              jobId:             job._id,
              userId:            m.userId || undefined,
              profileId:         m.profileId || undefined,
              applicantName:     m.applicantName,
              email:             m.email,
              phone:             m.phone,
              role:              "",
              skills:            m.skills,
              status:            "New" as const,
              applicationSource: "auto-matched" as const,
              matchPercentage:   m.matchPercentage,
              appliedDate:       new Date(),
            });
          }
        }
        if (docsToInsert.length > 0) {
          await JobApplication.insertMany(docsToInsert);
        }

        const toRemoveIds = [];
        for (const [uid, app] of existingMap.entries()) {
          if (app.status === "New") {
            toRemoveIds.push(app._id);
          }
        }
        if (toRemoveIds.length > 0) {
          await JobApplication.deleteMany({ _id: { $in: toRemoveIds } });
        }
      } catch (e) {
        console.error("Error syncing auto-matched candidates:", e);
      }
    }

    // ── Manual applications
    const appFilter: Record<string, unknown> = { jobId: jobIdObj, applicationSource: { $ne: "auto-matched" } };
    if (status) appFilter.status = status;
    if (search) {
      appFilter.$or = [
        { applicantName: { $regex: search, $options: "i" } },
        { email:         { $regex: search, $options: "i" } },
        { role:          { $regex: search, $options: "i" } },
      ];
    }
    const applications = await JobApplication.find(appFilter).sort("-appliedDate").lean();
    console.log(`[getApplications] Found manual applications: ${applications.length}`);

    // ── Auto-matched candidates (always returned, no search filter on matched)
    const matchedFilter: Record<string, unknown> = {
      jobId: jobIdObj,
      applicationSource: "auto-matched"
      // matchPercentage filter temporarily removed
    };
    if (status) matchedFilter.status = status;
    
    console.log(`[getApplications] matchedFilter:`, matchedFilter);
    const matchedCandidates = await JobApplication.find(matchedFilter)
      .sort("-matchPercentage")
      .lean();
    console.log(`[getApplications] Found matchedCandidates: ${matchedCandidates.length}`);

    // Collect all profile & user IDs from BOTH manual applications and auto-matched candidates
    const allProfileIds = [
      ...applications.map(a => a.profileId).filter(Boolean),
      ...matchedCandidates.map(c => c.profileId).filter(Boolean)
    ];
    const allUserIds = [
      ...applications.map(a => a.userId).filter(Boolean),
      ...matchedCandidates.map(c => c.userId).filter(Boolean)
    ];

    const User = require("../../models/User").default;
    const JobseekerProfile = require("../../models/JobseekerProfile").default;

    const [profiles, users] = await Promise.all([
      JobseekerProfile.find({ _id: { $in: allProfileIds } }).lean(),
      User.find({ _id: { $in: allUserIds } }).lean(),
    ]);

    const profileMap = new Map<string, any>(profiles.map((p: any) => [p._id.toString(), p]));
    const userMap = new Map<string, any>(users.map((u: any) => [u._id.toString(), u]));

    // Common helper to score and enrich an application document
    const enrichDocWithScore = (doc: any) => {
      const profile = doc.profileId ? profileMap.get(doc.profileId.toString()) : null;
      const user = doc.userId ? userMap.get(doc.userId.toString()) : null;

      let breakdown = null;
      if (profile && user) {
        const enrichedProf = {
          ...profile,
          user: { _id: user._id, email: user.email, name: user.name, phone: user.phone }
        };
        const score = scoreCandidate(job as any, enrichedProf as any);
        breakdown = {
          matchPercentage: score.matchPercentage,
          matchedSkills:  score.matchedSkills,
          missingSkills:  score.missingSkills,
          matchedNiceSkills: score.matchedNiceSkills,
          missingNiceSkills: score.missingNiceSkills,
          experienceFit:  score.experienceFit,
          candidateYears: score.candidateYears,
          requiredYears:  score.requiredYears,
          educationMatch: score.educationMatch,
          locationMatch:  score.locationMatch,
          coreSkillScore: score.coreSkillScore,
          niceSkillScore: score.niceSkillScore,
          titleScore:     score.titleScore,
          expScore:       score.expScore,
          locationScore:  score.locationScore,
          categoryScore:  score.categoryScore,
          educationScore: score.educationScore,
          respBonus:      score.respBonus,
          salaryBonus:    score.salaryBonus,
        };
      }

      return {
        ...doc,
        _id: doc._id?.toString() ?? "",
        jobId: doc.jobId?.toString() ?? "",
        matchPercentage: breakdown?.matchPercentage ?? doc.matchPercentage ?? 0,
        matchedSkills:  breakdown?.matchedSkills  ?? [],
        missingSkills:  breakdown?.missingSkills  ?? [],
        matchedNiceSkills: breakdown?.matchedNiceSkills ?? [],
        missingNiceSkills: breakdown?.missingNiceSkills ?? [],
        experienceFit:  breakdown?.experienceFit  ?? false,
        candidateYears: breakdown?.candidateYears ?? 0,
        requiredYears:  breakdown?.requiredYears  ?? 0,
        educationMatch: breakdown?.educationMatch ?? false,
        locationMatch:  breakdown?.locationMatch  ?? false,
        coreSkillScore: breakdown?.coreSkillScore ?? 0,
        niceSkillScore: breakdown?.niceSkillScore ?? 0,
        titleScore:     breakdown?.titleScore     ?? 0,
        expScore:       breakdown?.expScore       ?? 0,
        locationScore:  breakdown?.locationScore  ?? 0,
        categoryScore:  breakdown?.categoryScore  ?? 0,
        educationScore: breakdown?.educationScore ?? 0,
        respBonus:      breakdown?.respBonus      ?? 0,
        salaryBonus:    breakdown?.salaryBonus    ?? 0,
      };
    };

    const enrichedManual = applications.map(enrichDocWithScore);
    const enrichedMatchedAll = matchedCandidates.map(enrichDocWithScore);

    // DEDUPLICATION: Remove candidates from matchedCandidates if they are already in manual applications
    const manualUserIdsSet = new Set(enrichedManual.map(a => a.userId?.toString()).filter(Boolean));
    const manualEmailsSet = new Set(enrichedManual.map(a => a.email?.toLowerCase().trim()).filter(Boolean));

    const deduplicatedMatched = enrichedMatchedAll.filter(c => {
      const uId = c.userId?.toString();
      const email = c.email?.toLowerCase().trim();
      return !manualUserIdsSet.has(uId) && !manualEmailsSet.has(email) && c.matchPercentage >= 50;
    });

    res.json({
      success: true,
      job: { ...job, _id: job._id?.toString() ?? "" },
      applications: enrichedManual,
      matchedCandidates: deduplicatedMatched,
      total: enrichedManual.length,
      matchedTotal: deduplicatedMatched.length,
    });
  } catch (err) {
    console.error("[getApplications] Error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch applications" });
  }
};

// ─── PATCH /admin/jobs/:id/applications/:appId/status ─────────────────────────
export const updateApplicationStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { appId } = req.params;
    const { status } = req.body;

    if (!["New", "Shortlisted", "Rejected"].includes(status)) {
      res.status(400).json({ success: false, message: "Invalid status" });
      return;
    }

    const application = await JobApplication.findByIdAndUpdate(appId, { status }, { new: true }).lean();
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
        console.error("Failed to create status update notification:", err);
      }
    }

    res.json({
      success: true,
      message: "Application status updated",
      application: { ...application, _id: application._id.toString() },
    });
  } catch {
    res.status(500).json({ success: false, message: "Failed to update application status" });
  }
};
