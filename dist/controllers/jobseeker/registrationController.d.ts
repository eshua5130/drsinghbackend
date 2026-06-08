import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getRegistrationStatus: (req: AuthRequest, res: Response) => Promise<void>;
export declare const sendMobileOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const verifyMobileOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const sendEmailOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const verifyEmailOtp: (req: AuthRequest, res: Response) => Promise<void>;
export declare const savePersonalDetails: (req: AuthRequest, res: Response) => Promise<void>;
export declare const savePaymentDetails: (req: AuthRequest, res: Response) => Promise<void>;
export declare const saveEducationDetails: (req: AuthRequest, res: Response) => Promise<void>;
export declare const saveExperience: (req: AuthRequest, res: Response) => Promise<void>;
export declare const saveCategoryDetails: (req: AuthRequest, res: Response) => Promise<void>;
export declare const saveSkills: (req: AuthRequest, res: Response) => Promise<void>;
export declare const saveDocuments: (req: AuthRequest, res: Response) => Promise<void>;
export declare const completeRegistration: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=registrationController.d.ts.map