import { IJob } from "../models/Job";
export interface MatchBreakdown {
    totalScore: number;
    skillsScore: number;
    experienceScore: number;
    categoryScore: number;
    locationScore: number;
    jobTypeScore: number;
    educationScore: number;
    levelScore: number;
    matchedSkills: string[];
    missingSkills: string[];
    experienceFit: boolean;
    candidateYears: number;
    requiredYears: number;
    locationScore_pct: number;
}
export declare function calcYearsOfExperience(workExperience: any[]): number;
export declare function normalise(arr: string[] | undefined | null): string[];
export declare function normStr(s: string | undefined | null): string;
export declare function parseRequiredYearRange(exp: string | undefined): [number, number];
export declare function candidateEduLevel(profile: any): number;
export declare function jobRequiredEduLevel(edu: string | undefined): number;
export declare function levelRank(l: string | undefined): number;
export declare function yearsToLevel(years: number): number;
export declare function calculateMatchScore(profile: any, job: IJob): MatchBreakdown;
//# sourceMappingURL=matching.d.ts.map