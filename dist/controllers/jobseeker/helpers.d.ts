export declare function getProfile(userId: string): Promise<(import("mongoose").Document<unknown, {}, import("../../models/JobseekerProfile").IJobseekerProfile, {}, {}> & import("../../models/JobseekerProfile").IJobseekerProfile & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}) | null>;
export declare function sortExperience(expList: any[]): any[];
export declare function maybeUpload(file: Express.Multer.File | undefined, folder: string): Promise<string | undefined>;
export declare function isStep1ProfileValid(profile: any): boolean;
//# sourceMappingURL=helpers.d.ts.map