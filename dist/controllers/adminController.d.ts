import { Request, Response } from "express";
import { AuthRequest } from "../types";
export declare const getAdminStats: (req: Request, res: Response) => Promise<void>;
export declare const getReportsAnalytics: (req: Request, res: Response) => Promise<void>;
export declare const getPayments: (req: Request, res: Response) => Promise<void>;
export declare const updatePaymentStatus: (req: Request, res: Response) => Promise<void>;
export declare const getAdminDashboard: (req: Request, res: Response) => Promise<void>;
export declare const updateAdminProfile: (req: AuthRequest, res: Response) => Promise<void>;
export declare const refundPayment: (req: Request, res: Response) => Promise<void>;
export declare const rejectRefund: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=adminController.d.ts.map