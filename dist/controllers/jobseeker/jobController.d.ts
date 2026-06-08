import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getRecommendedJobs: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getJobseekerJobById: (req: AuthRequest, res: Response) => Promise<void>;
export declare const applyForJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getJobseekerApplications: (req: AuthRequest, res: Response) => Promise<void>;
export declare const withdrawApplication: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getJobseekerDashboard: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=jobController.d.ts.map