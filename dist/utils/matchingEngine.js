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
    "10th": 1,
    "ssc": 1,
    "intermediate": 2,
    "12th": 2,
    "hsc": 2,
    "puc": 2,
    "diploma": 3,
    "polytechnic": 3,
    "bachelor": 4,
    "graduate": 4,
    "b.tech": 4,
    "b.e": 4,
    "be": 4,
    "btech": 4,
    "b.sc": 4,
    "bsc": 4,
    "b.com": 4,
    "bcom": 4,
    "bba": 4,
    "b.a": 4,
    "ba": 4,
    "b.pharm": 4,
    "nursing": 4,
    "gnm": 3,
    "anm": 3,
    "mbbs": 5,
    "postgraduate": 5,
    "master": 5,
    "m.tech": 5,
    "m.sc": 5,
    "msc": 5,
    "mba": 5,
    "m.com": 5,
    "phd": 6,
    "doctorate": 6,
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
    if (!edu || edu.trim() === "")
        return -1; // -1 means "not specified" (no requirement)
    const s = normalise(edu);
    // Check for "any" or "fresher" meaning no specific education required
    if (s.includes("any graduate") || s.includes("any qualification"))
        return 4; // "Any Graduate" means at least bachelor level
    for (const [key, val] of Object.entries(EDU_LEVEL)) {
        if (s.includes(key))
            return val;
    }
    return 0; // recognized field but unknown keyword → treat as no specific req
}
// ── Main scorer ────────────────────────────────────────────────────────────────
function scoreCandidate(job, profile) {
    // Normalize candidate's raw skills
    const candSkillsRaw = profile.skills ?? [];
    const candSkillsNorm = candSkillsRaw.map(smartNormalize);
    // Extract work experience descriptions for deeper fuzzy matching
    const expDescriptions = (profile.workExperience ?? [])
        .flatMap(exp => Array.isArray(exp.description) ? exp.description : [exp.description])
        .filter(Boolean)
        .map(smartNormalize);
    const allCandTextNorm = [...candSkillsNorm, ...expDescriptions];
    // ── 1. Must-Have / Core Skills Score /30
    const jobCoreSkills = (job.skills ?? []);
    const matchedCore = [];
    const missingCore = [];
    for (const skill of jobCoreSkills) {
        const skillNorm = smartNormalize(skill);
        // Overlap checks (synonyms, substring matches against skills OR descriptions)
        const isMatched = allCandTextNorm.some(cs => cs.includes(skillNorm) || skillNorm.includes(cs));
        if (isMatched) {
            matchedCore.push(skill);
        }
        else {
            missingCore.push(skill);
        }
    }
    // When job has no core skills listed:
    //  - If candidate also has no skills → neutral partial (50%) — both sides are unknown
    //  - If candidate HAS skills → give full marks (job didn't restrict skills)
    // When job has skills listed → normal ratio scoring
    let coreSkillScore;
    if (jobCoreSkills.length === 0) {
        coreSkillScore = candSkillsRaw.length > 0
            ? WEIGHTS.coreSkills // candidate has skills, job doesn't require any → full
            : WEIGHTS.coreSkills * 0.5; // neither side has skills → neutral 50%
    }
    else {
        // Job has required skills — score purely by how many the candidate matches
        coreSkillScore = (matchedCore.length / jobCoreSkills.length) * WEIGHTS.coreSkills;
    }
    // ── 2. Nice-to-Have Skills Score /10
    // niceToHave can be string or string[]
    const jobNiceSkillsRaw = Array.isArray(job.niceToHave)
        ? job.niceToHave
        : (job.niceToHave ? String(job.niceToHave).split("\n").filter(Boolean) : []);
    const matchedNice = [];
    const missingNice = [];
    for (const skill of jobNiceSkillsRaw) {
        const skillNorm = smartNormalize(skill);
        const isMatched = allCandTextNorm.some(cs => cs.includes(skillNorm) || skillNorm.includes(cs));
        if (isMatched) {
            matchedNice.push(skill);
        }
        else {
            missingNice.push(skill);
        }
    }
    // When job has no nice-to-have skills:
    //  - candidate with skills → small bonus (25%)
    //  - candidate without skills → fully neutral (0 extra) — it's not counted against them
    const niceSkillScore = jobNiceSkillsRaw.length > 0
        ? (matchedNice.length / jobNiceSkillsRaw.length) * WEIGHTS.niceSkills
        : candSkillsRaw.length > 0
            ? WEIGHTS.niceSkills * 0.25 // small bonus for having skills when none required
            : 0; // no skills + no requirements → no bonus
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
        titleScore = 0; // Fresher has no past titles to match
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
    // Use numeric fields directly; fall back to string parsing for legacy records
    const reqYears = (job.minExperience !== undefined && job.minExperience !== null)
        ? job.minExperience
        : parseExperienceYears(job.experience);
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
    // ── 5.5 Salary Match Bonus
    // If the candidate expected salary matches the job salary exactly, we add a small 5% bonus to the total match score.
    let salaryBonus = 0;
    if (job.salary && profile.expectedSalary && job.salary === profile.expectedSalary) {
        salaryBonus = 5;
    }
    // ── 6. Category / Department Score /10
    const candCategoriesNorm = (profile.jobCategories ?? []).map(normalise);
    const categoryScore = candCategoriesNorm.includes(normalise(job.category))
        ? WEIGHTS.category
        : 0;
    // ── 7. Education Match Score /10
    const reqEduLevel = requiredEducationLevel(job.education);
    const candEduLevel = educationLevel(profile);
    //
    // reqEduLevel = -1  → job has NO education field at all → give full marks (not relevant)
    // reqEduLevel =  0  → job has an education field but we didn't recognise the keyword → give partial marks (5/10)
    // reqEduLevel >= 1  → specific requirement: match only if candidate meets or exceeds it
    let educationMatch;
    let educationScore;
    if (reqEduLevel === -1) {
        // No education requirement specified → everyone gets full marks
        educationMatch = true;
        educationScore = WEIGHTS.education;
    }
    else if (reqEduLevel === 0) {
        // Requirement field exists but unrecognised keyword → neutral partial score
        educationMatch = true;
        educationScore = WEIGHTS.education * 0.5;
    }
    else {
        // Specific requirement: candidate must meet or exceed it
        educationMatch = candEduLevel >= reqEduLevel;
        educationScore = educationMatch ? WEIGHTS.education : 0;
    }
    // ── 5.6 Responsibilities & Requirements Match Bonus
    // Extract keywords from job requirements/responsibilities and match against candidate experience text
    const jobReqResText = [...(job.responsibilities || []), ...(job.requirements || [])].join(" ");
    const jobReqResKeywords = extractTitleKeywords(jobReqResText);
    const candExpText = (profile.workExperience ?? [])
        .flatMap(exp => Array.isArray(exp.description) ? exp.description : [exp.description])
        .filter(Boolean)
        .join(" ");
    const candExpKeywords = extractTitleKeywords(candExpText);
    // Overlap keywords
    const matchedRespKeywords = jobReqResKeywords.filter(k => candExpKeywords.includes(k));
    // 2% bonus per matched keyword, capped at 10% total boost
    const respBonus = Math.min(10, matchedRespKeywords.length * 2);
    const totalScore = Math.min(100, Math.round(coreSkillScore + niceSkillScore + titleScore + expScore + locationScore + categoryScore + educationScore + salaryBonus + respBonus));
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
        respBonus: Math.round(respBonus),
        salaryBonus: Math.round(salaryBonus),
    };
}
/**
 * Score ALL registered jobseekers against a job and return those above threshold,
 * sorted descending by match percentage.
 */
async function matchCandidatesForJob(job, minScore = 50) {
    const JobseekerProfile = (await Promise.resolve().then(() => __importStar(require("../models/JobseekerProfile")))).default;
    const User = (await Promise.resolve().then(() => __importStar(require("../models/User")))).default;
    const profiles = await JobseekerProfile.find({}).lean();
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