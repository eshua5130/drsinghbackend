import { Response as ExpressResponse } from "express";
import { AuthRequest } from "../../types";
export declare const getCourseStats: (_req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getCourses: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const createCourse: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const updateCourse: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const deleteCourse: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getEnrollments: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getCourseContent: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const createModule: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const updateModule: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const deleteModule: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const createLesson: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const updateLesson: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const deleteLesson: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const getCourseWaivers: (_req: AuthRequest, res: ExpressResponse) => Promise<void>;
export declare const decideCourseWaiver: (req: AuthRequest, res: ExpressResponse) => Promise<void>;
//# sourceMappingURL=courseController.d.ts.map