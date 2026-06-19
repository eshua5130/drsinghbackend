import { IJob } from "../models/Job";
import { IJobseekerProfile } from "../models/JobseekerProfile";
export interface MatchResult {
    userId: string;
    profileId: string;
    applicantName: string;
    email: string;
    phone: string;
    skills: string[];
    matchPercentage: number;
    matchedSkills: string[];
    missingSkills: string[];
    matchedNiceSkills: string[];
    missingNiceSkills: string[];
    experienceFit: boolean;
    candidateYears: number;
    requiredYears: number;
    educationMatch: boolean;
    locationMatch: boolean;
    titleFit: boolean;
    pastTitles: string[];
    coreSkillScore: number;
    niceSkillScore: number;
    titleScore: number;
    expScore: number;
    locationScore: number;
    categoryScore: number;
    educationScore: number;
    respBonus: number;
    salaryBonus: number;
}
export declare function scoreCandidate(job: IJob, profile: IJobseekerProfile & {
    user: {
        _id?: string;
        email?: string;
        name?: string;
        phone?: string;
    };
}): MatchResult;
/**
 * Score ALL registered jobseekers against a job and return those above threshold,
 * sorted descending by match percentage.
 */
export declare function matchCandidatesForJob(job: IJob, minScore?: number): Promise<MatchResult[]>;
//# sourceMappingURL=matchingEngine.d.ts.map