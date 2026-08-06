import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getAgencyProfile: (req: AuthRequest, res: Response) => Promise<void>;
export declare const upsertAgencyProfile: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getAgencyCandidates: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getAgencyStats: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getAgencyJobs: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getAgencyJobById: (req: AuthRequest, res: Response) => Promise<void>;
export declare const createAgencyJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const updateAgencyJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const deleteAgencyJob: (req: AuthRequest, res: Response) => Promise<void>;
export declare const getAgencyJobApplications: (req: AuthRequest, res: Response) => Promise<void>;
export declare const updateAgencyApplicationStatus: (req: AuthRequest, res: Response) => Promise<void>;
export declare const sendAgencyMobileOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const verifyAgencyMobileOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const sendAgencyEmailOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const verifyAgencyEmailOtp: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=agencyController.d.ts.map