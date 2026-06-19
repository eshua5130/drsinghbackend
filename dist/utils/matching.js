"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calcYearsOfExperience = calcYearsOfExperience;
exports.normalise = normalise;
exports.normStr = normStr;
exports.parseRequiredYearRange = parseRequiredYearRange;
exports.candidateEduLevel = candidateEduLevel;
exports.jobRequiredEduLevel = jobRequiredEduLevel;
exports.levelRank = levelRank;
exports.yearsToLevel = yearsToLevel;
exports.calculateMatchScore = calculateMatchScore;
function calcYearsOfExperience(workExperience) {
    if (!workExperience || workExperience.length === 0)
        return 0;
    let months = 0;
    const now = new Date();
    for (const exp of workExperience) {
        const start = exp.startDate ? new Date(exp.startDate) : null;
        const end = exp.isCurrent ? now : (exp.endDate ? new Date(exp.endDate) : null);
        if (start && end && end > start) {
            months +=
                (end.getFullYear() - start.getFullYear()) * 12 +
                    (end.getMonth() - start.getMonth());
        }
    }
    return Math.floor(months / 12);
}
function normalise(arr) {
    return (arr ?? []).map((s) => s.toLowerCase().trim()).filter(Boolean);
}
function normStr(s) {
    return (s ?? "").toLowerCase().trim();
}
function parseRequiredYearRange(exp) {
    if (!exp)
        return [0, Infinity];
    const low = normStr(exp);
    if (low.includes("fresher") || low.includes("0"))
        return [0, 0];
    const twoNum = low.match(/(\d+)\s*[-–—to]+\s*(\d+)/);
    if (twoNum)
        return [parseInt(twoNum[1], 10), parseInt(twoNum[2], 10)];
    const plusNum = low.match(/(\d+)\s*\+/);
    if (plusNum)
        return [parseInt(plusNum[1], 10), Infinity];
    const oneNum = low.match(/(\d+)/);
    if (oneNum) {
        const n = parseInt(oneNum[1], 10);
        return [n, n];
    }
    return [0, Infinity];
}
function candidateEduLevel(profile) {
    const ed = profile.educationDetails;
    if (!ed)
        return 0;
    if (ed.postgraduate?.name?.trim())
        return 5;
    if (ed.professionalCourse?.name?.trim())
        return 4;
    if (ed.diploma?.name?.trim())
        return 3;
    if (ed.intermediate?.schoolName?.trim())
        return 2;
    if (ed.highSchool?.schoolName?.trim())
        return 1;
    return 0;
}
function jobRequiredEduLevel(edu) {
    if (!edu)
        return 0;
    const e = normStr(edu);
    if (/m\.tech|mba|master|post.?grad|pg\b/.test(e))
        return 5;
    if (/b\.e|b\.tech|bachelor|graduation|degree|b\.sc|bca|b\.com/.test(e))
        return 4;
    if (/diploma/.test(e))
        return 3;
    if (/12th|hsc|intermediate|plus.?two/.test(e))
        return 2;
    if (/10th|ssc|matriculation|high.?school/.test(e))
        return 1;
    return 0;
}
function levelRank(l) {
    const s = normStr(l);
    if (!s)
        return 0;
    if (/lead|principal|architect|director|vp|c[_-]?level|exec/.test(s))
        return 5;
    if (/senior|sr\.?/.test(s))
        return 4;
    if (/mid|middle|staff/.test(s))
        return 3;
    if (/junior|jr\.?/.test(s))
        return 2;
    if (/entry|intern|fresher|trainee|associate/.test(s))
        return 1;
    return 0;
}
function yearsToLevel(years) {
    if (years >= 10)
        return 5;
    if (years >= 6)
        return 4;
    if (years >= 3)
        return 3;
    if (years >= 1)
        return 2;
    return 1;
}
function calculateMatchScore(profile, job) {
    const candidateSkills = normalise(profile.skills);
    const jobSkills = normalise(job.skills);
    const matchedSkills = [];
    const missingSkills = [];
    let rawSkillCredit = 0;
    if (jobSkills.length > 0) {
        for (const js of jobSkills) {
            const exact = candidateSkills.includes(js);
            const partial = !exact && candidateSkills.some((cs) => cs.includes(js) || js.includes(cs));
            if (exact) {
                matchedSkills.push(js);
                rawSkillCredit += 1;
            }
            else if (partial) {
                matchedSkills.push(js);
                rawSkillCredit += 0.5;
            }
            else {
                missingSkills.push(js);
            }
        }
    }
    const skillsScore = jobSkills.length === 0
        ? 35
        : Math.round((rawSkillCredit / jobSkills.length) * 35);
    const candidateYears = calcYearsOfExperience(profile.workExperience ?? []);
    // Use numeric fields directly; fall back to string parsing for legacy records
    const minY = (job.minExperience !== undefined && job.minExperience !== null)
        ? job.minExperience
        : parseRequiredYearRange(job.experience)[0];
    const maxY = (job.maxExperience !== undefined && job.maxExperience !== null && job.maxExperience > 0)
        ? job.maxExperience
        : parseRequiredYearRange(job.experience)[1];
    const requiredYears = minY;
    let experienceScore;
    let experienceFit;
    if (candidateYears >= minY && candidateYears <= maxY) {
        experienceScore = 20;
        experienceFit = true;
    }
    else if (candidateYears < minY) {
        const ratio = minY > 0 ? Math.min(candidateYears / minY, 1) : 1;
        experienceScore = Math.round(ratio * 14);
        experienceFit = false;
    }
    else {
        experienceScore = 15;
        experienceFit = true;
    }
    const candidateCategories = normalise(profile.jobCategories);
    const jobCat = normStr(job.category);
    const jobCatWords = jobCat.split(/\s+/);
    const exactCatMatch = candidateCategories.includes(jobCat);
    const fuzzyCatMatch = !exactCatMatch && candidateCategories.some((cc) => jobCatWords.some((w) => w.length > 3 && cc.includes(w)) ||
        jobCatWords.some((w) => w.length > 3 && (job.department ?? "").toLowerCase().includes(w)));
    const categoryScore = exactCatMatch ? 15 : fuzzyCatMatch ? 8 : 0;
    const candidateLocations = normalise(profile.preferredLocations);
    const jobLocation = normStr(job.location);
    const isRemote = job.workMode === "Remote" || jobLocation === "remote";
    const isHybrid = job.workMode === "Hybrid";
    let locationScore;
    if (isRemote) {
        locationScore = 10;
    }
    else if (candidateLocations.some((l) => jobLocation.includes(l) || l.includes(jobLocation))) {
        locationScore = 10;
    }
    else if (isHybrid) {
        locationScore = 5;
    }
    else {
        locationScore = 0;
    }
    const candidateEmpTypes = normalise((profile.workExperience ?? []).map((e) => e.employmentType));
    const jobTypeNorm = normStr(job.jobType);
    const jobTypeScore = candidateEmpTypes.includes(jobTypeNorm) ? 8 : 4;
    const candEdu = candidateEduLevel(profile);
    const reqEdu = jobRequiredEduLevel(job.education);
    let educationScore;
    if (candEdu >= reqEdu) {
        educationScore = 7;
    }
    else if (candEdu === reqEdu - 1) {
        educationScore = 4;
    }
    else {
        educationScore = 0;
    }
    const jobLevel = levelRank(job.employmentLevel);
    const candLevel = yearsToLevel(candidateYears);
    const levelDiff = Math.abs(jobLevel - candLevel);
    const levelScore = levelDiff === 0 ? 5 : levelDiff === 1 ? 3 : 0;
    const totalScore = Math.min(100, skillsScore + experienceScore + categoryScore + locationScore +
        jobTypeScore + educationScore + levelScore);
    return {
        totalScore,
        skillsScore,
        experienceScore,
        categoryScore,
        locationScore,
        jobTypeScore,
        educationScore,
        levelScore,
        matchedSkills,
        missingSkills,
        experienceFit,
        candidateYears,
        requiredYears,
        locationScore_pct: locationScore,
    };
}
//# sourceMappingURL=matching.js.map