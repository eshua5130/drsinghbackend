import { Response as ExpressResponse } from "express";
import { AuthRequest } from "../../types";
export declare const getSkillStats: (_req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getSkillTests: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getSkillTestById: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const createSkillTest: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const updateSkillTest: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const deleteSkillTest: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getTestQuestions: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const addQuestion: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const updateQuestion: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const deleteQuestion: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getTestResults: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const assignSkillTest: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getAssignedTests: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const approveRetake: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
//# sourceMappingURL=skillController.d.ts.map