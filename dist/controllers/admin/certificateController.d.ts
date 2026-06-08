import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getAdminCertificates: (req: AuthRequest, res: Response) => Promise<void>;
export declare const issueCertificate: (req: AuthRequest, res: Response) => Promise<void>;
export declare const revokeCertificate: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=certificateController.d.ts.map