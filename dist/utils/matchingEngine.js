"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoreCandidate = scoreCandidate;
exports.matchCandidatesForJob = matchCandidatesForJob;
// ─── Score weights (total = 100) ──────────────────────────────────────────────
const WEIGHTS = {
    coreSkills: 30, // Must-have skills overlap
    niceSkills: 10, // Nice-to-have skills match
    titleMatch: 15, // Overlap in past work titles with job title
    experience: 15, // Experience years compatibility
    location: 10, // Location & work mode fit
    category: 10, // Category / Department fit
    education: 10, // Highest completed education level
};
// ── Helpers ────────────────────────────────────────────────────────────────────
function normalise(s) {
    return s.toLowerCase().trim();
}
/** Smart normalizer for skills matching (e.g. "React.js" -> "reactjs") */
function smartNormalize(s) {
    return s.toLowerCase()
        .replace(/[\s\-_.\+]+/g, "") // remove spaces, dashes, dots, pluses, underscores
        .replace("javascript", "js") // handle js/javascript equivalence
        .replace("typescript", "ts") // handle ts/typescript equivalence
        .trim();
}
/** Extracts core keywords from a job title (ignoring stop words) */
function extractTitleKeywords(title) {
    const stopWords = new Set(["and", "or", "the", "a", "an", "of", "in", "for", "with", "to", "at", "by", "from", "on"]);
    return title.toLowerCase()
        .replace(/[()\/\\,\-]+/g, " ") // replace brackets, slashes, dashes with spaces
        .split(/\s+/)
        .map(w => w.trim())
        .filter(w => w.length > 1 && !stopWords.has(w));
}
/** Parse experience string to numeric lower bound */
function parseExperienceYears(exp) {
    if (!exp)
        return 0;
    const s = normalise(exp);
    if (s.includes("fresher") || s.includes("0"))
        return 0;
    const range = s.match(/(\d+)\s*[-–]\s*(\d+)/);
    if (range)
        return parseInt(range[1]);
    const single = s.match(/(\d+)/);
    return single ? parseInt(single[1]) : 0;
}
/** Count total work experience years from candidate's past jobs */
function candidateExperienceYears(profile) {
    if (!profile.workExperience || profile.workExperience.length === 0)
        return 0;
    let total = 0;
    for (const exp of profile.workExperience) {
        const start = exp.startDate ? new Date(exp.startDate).getFullYear() : 0;
        const end = exp.isCurrent ? new Date().getFullYear()
            : exp.endDate ? new Date(exp.endDate).getFullYear() : start;
        total += Math.max(0, end - start);
    }
    return total;
}
/** Rough education level mapping */
const EDU_LEVEL = {
    "high school": 1,
    "intermediate": 2,
    "diploma": 3,
    "bachelor": 4,
    "graduate": 4,
    "postgraduate": 5,
    "master": 5,
    "phd": 6,
};
function educationLevel(profile) {
    const edu = profile.educationDetails;
    if (!edu)
        return 0;
    if (edu.postgraduate?.name)
        return 5;
    if (edu.professionalCourse?.name)
        return 4;
    if (edu.diploma?.name)
        return 3;
    if (edu.intermediate?.schoolName)
        return 2;
    if (edu.highSchool?.schoolName)
        return 1;
    return 0;
}
function requiredEducationLevel(edu) {
    if (!edu)
        return 0;
    const s = normalise(edu);
    for (const [key, val] of Object.entries(EDU_LEVEL)) {
        if (s.includes(key))
            return val;
    }
    return 0;
}
// ── Main scorer ────────────────────────────────────────────────────────────────
function scoreCandidate(job, profile) {
    // Normalize candidate's raw skills
    const candSkillsRaw = profile.skills ?? [];
    const candSkillsNorm = candSkillsRaw.map(smartNormalize);
    // ── 1. Must-Have / Core Skills Score /30
    const jobCoreSkills = (job.skills ?? []);
    const matchedCore = [];
    const missingCore = [];
    for (const skill of jobCoreSkills) {
        const skillNorm = smartNormalize(skill);
        // Overlap checks (synonyms, substring matches)
        const isMatched = candSkillsNorm.some(cs => cs.includes(skillNorm) || skillNorm.includes(cs));
        if (isMatched) {
            matchedCore.push(skill);
        }
        else {
            missingCore.push(skill);
        }
    }
    const coreSkillScore = jobCoreSkills.length > 0
        ? (matchedCore.length / jobCoreSkills.length) * WEIGHTS.coreSkills
        : WEIGHTS.coreSkills;
    // ── 2. Nice-to-Have Skills Score /10
    // niceToHave can be string or string[]
    const jobNiceSkillsRaw = Array.isArray(job.niceToHave)
        ? job.niceToHave
        : (job.niceToHave ? String(job.niceToHave).split("\n").filter(Boolean) : []);
    const matchedNice = [];
    const missingNice = [];
    for (const skill of jobNiceSkillsRaw) {
        const skillNorm = smartNormalize(skill);
        const isMatched = candSkillsNorm.some(cs => cs.includes(skillNorm) || skillNorm.includes(cs));
        if (isMatched) {
            matchedNice.push(skill);
        }
        else {
            missingNice.push(skill);
        }
    }
    const niceSkillScore = jobNiceSkillsRaw.length > 0
        ? (matchedNice.length / jobNiceSkillsRaw.length) * WEIGHTS.niceSkills
        : WEIGHTS.niceSkills * 0.5; // Neutral weight if no nice-to-have is specified
    // ── 3. Role / Title Relevance Score /15 (LinkedIn / Naukri Style)
    const jobTitleKeywords = extractTitleKeywords(job.title);
    const pastTitles = (profile.workExperience ?? []).map(exp => exp.jobTitle).filter(Boolean);
    let maxTitleKeywordMatches = 0;
    for (const title of pastTitles) {
        const pastKeywords = extractTitleKeywords(title);
        const overlap = jobTitleKeywords.filter(k => pastKeywords.includes(k));
        if (overlap.length > maxTitleKeywordMatches) {
            maxTitleKeywordMatches = overlap.length;
        }
    }
    // Calculate Title Score based on overlapping terms
    let titleScore = 0;
    if (pastTitles.length === 0) {
        titleScore = WEIGHTS.titleMatch * 0.3; // fresheres get partial marks to avoid penalty
    }
    else if (jobTitleKeywords.length === 0) {
        titleScore = WEIGHTS.titleMatch;
    }
    else {
        // scale by keyword coverage
        const coverage = Math.min(1.0, maxTitleKeywordMatches / Math.max(1, jobTitleKeywords.length));
        titleScore = coverage * WEIGHTS.titleMatch;
    }
    const titleFit = pastTitles.length === 0 || maxTitleKeywordMatches > 0;
    // ── 4. Experience Compatibility Score /15
    const reqYears = parseExperienceYears(job.experience);
    const candYears = candidateExperienceYears(profile);
    let expScore = 0;
    if (reqYears === 0) {
        expScore = WEIGHTS.experience; // fresher job -> full score
    }
    else if (candYears >= reqYears) {
        expScore = WEIGHTS.experience; // meets or exceeds -> full score
    }
    else {
        expScore = (candYears / reqYears) * WEIGHTS.experience; // partial points proportional
    }
    const experienceFit = candYears >= reqYears;
    // ── 5. Location & Work Mode Fit Score /10
    const preferredLocsNorm = (profile.preferredLocations ?? []).map(normalise);
    const jobLocNorm = normalise(job.location);
    const isRemote = job.workMode === "Remote";
    const locationMatch = isRemote || preferredLocsNorm.some(l => jobLocNorm.includes(l) || l.includes(jobLocNorm));
    const locationScore = locationMatch ? WEIGHTS.location : 0;
    // ── 6. Category / Department Score /10
    const candCategoriesNorm = (profile.jobCategories ?? []).map(normalise);
    const categoryScore = candCategoriesNorm.includes(normalise(job.category))
        ? WEIGHTS.category
        : 0;
    // ── 7. Education Match Score /10
    const reqEduLevel = requiredEducationLevel(job.education);
    const candEduLevel = educationLevel(profile);
    const educationMatch = reqEduLevel === 0 || candEduLevel >= reqEduLevel;
    const educationScore = educationMatch ? WEIGHTS.education : 0;
    const totalScore = Math.min(100, Math.round(coreSkillScore + niceSkillScore + titleScore + expScore + locationScore + categoryScore + educationScore));
    return {
        userId: profile.user._id?.toString() ?? "",
        profileId: profile._id?.toString() ?? "",
        applicantName: [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Unknown",
        email: profile.user.email ?? "",
        phone: profile.phone ?? "",
        skills: profile.skills ?? [],
        matchPercentage: totalScore,
        matchedSkills: matchedCore,
        missingSkills: missingCore,
        matchedNiceSkills: matchedNice,
        missingNiceSkills: missingNice,
        experienceFit,
        candidateYears: candYears,
        requiredYears: reqYears,
        educationMatch,
        locationMatch,
        titleFit,
        pastTitles,
        coreSkillScore: Math.round(coreSkillScore),
        niceSkillScore: Math.round(niceSkillScore),
        titleScore: Math.round(titleScore),
        expScore: Math.round(expScore),
        locationScore: Math.round(locationScore),
        categoryScore: Math.round(categoryScore),
        educationScore: Math.round(educationScore),
    };
}
/**
 * Score ALL registered jobseekers against a job and return those above threshold,
 * sorted descending by match percentage.
 */
async function matchCandidatesForJob(job, minScore = 50) {
    const JobseekerProfile = (await Promise.resolve().then(() => __importStar(require("../models/JobseekerProfile")))).default;
    const User = (await Promise.resolve().then(() => __importStar(require("../models/User")))).default;
    const profiles = await JobseekerProfile.find({ registrationCompleted: true }).lean();
    const results = [];
    for (const profile of profiles) {
        // Fetch user to get email + name
        const user = await User.findById(profile.user).select("email name phone").lean();
        if (!user)
            continue;
        const enriched = { ...profile, user: { _id: profile.user, email: user.email, name: user.name, phone: user.phone } };
        const result = scoreCandidate(job, enriched);
        if (result.matchPercentage >= minScore) {
            results.push(result);
        }
    }
    return results.sort((a, b) => b.matchPercentage - a.matchPercentage);
}
//# sourceMappingURL=matchingEngine.js.map