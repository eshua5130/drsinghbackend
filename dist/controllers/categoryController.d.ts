import { Request, Response } from "express";
export declare const getCategories: (req: Request, res: Response) => Promise<void>;
export declare const getSkillsByCategory: (req: Request, res: Response) => Promise<void>;
export declare const createCategory: (req: Request, res: Response) => Promise<void>;
export declare const updateCategory: (req: Request, res: Response) => Promise<void>;
export declare const deleteCategory: (req: Request, res: Response) => Promise<void>;
export declare const seedDefaultCategories: () => Promise<void>;
//# sourceMappingURL=categoryController.d.ts.map