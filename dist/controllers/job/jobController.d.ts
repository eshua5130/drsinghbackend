import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getJobStats: (_req: AuthRequest, res: Response) => Promise<void>;
export declare const getJobs: (req: AuthRequest, res: Response) => Promise<void>;
export declare const createJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const updateJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const deleteJob: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Admin approves a Pending job:
 * 1. Sets status → Active
 * 2. Runs auto-matching against all registered jobseekers
 * 3. Stores matched candidates as JobApplication records with source="auto-matched"
 */
export declare const approveJob: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Returns:
 *   - applications: jobseekers who manually applied
 *   - matchedCandidates: auto-shortlisted with match % and skill breakdown
 */
export declare const getApplications: (req: AuthRequest, res: Response) => Promise<void>;
export declare const updateApplicationStatus: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=jobController.d.ts.map