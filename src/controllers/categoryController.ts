import { Request, Response } from "express";
import Category from "../models/Category";

interface SubsectionInput {
  name: string;
  skills: string[];
}

// Public: Get all categories with skills
export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({ success: true, categories });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch categories",
    });
  }
};

// Public: Get skills by category name
export const getSkillsByCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category } = req.query;
    if (!category) {
      res.status(400).json({ success: false, message: "Category query parameter is required" });
      return;
    }

    const matchedCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${String(category).trim()}$`, "i") }
    });

    if (!matchedCategory) {
      res.status(404).json({ success: false, message: "Category not found" });
      return;
    }

    res.status(200).json({
      success: true,
      categoryName: matchedCategory.name,
      skills: matchedCategory.skills,
      subsections: matchedCategory.subsections || []
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch skills by category",
    });
  }
};

// Admin: Create a new category
export const createCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, skills, subsections } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ success: false, message: "Category name is required" });
      return;
    }

    const trimmedName = name.trim();
    const existing = await Category.findOne({ name: { $regex: new RegExp(`^${trimmedName}$`, "i") } });
    if (existing) {
      res.status(400).json({ success: false, message: "Category already exists" });
      return;
    }

    let finalSkills: string[] = [];
    let finalSubsections: SubsectionInput[] = [];
    let hasSubsections = false;

    if (Array.isArray(subsections) && subsections.length > 0) {
      finalSubsections = subsections.map((sub: any) => ({
        name: String(sub.name || "").trim(),
        skills: Array.isArray(sub.skills) ? sub.skills.map((s: string) => s.trim()).filter(Boolean) : [],
      })).filter((sub: SubsectionInput) => sub.name);

      if (finalSubsections.length > 0) {
        hasSubsections = true;
      }
    }

    if (hasSubsections) {
      // Collect union of all skills across subsections
      const unionSet = new Set<string>();
      finalSubsections.forEach((sub: SubsectionInput) => sub.skills.forEach((s: string) => unionSet.add(s)));
      finalSkills = Array.from(unionSet);
    } else {
      finalSkills = Array.isArray(skills) ? skills.map((s: string) => s.trim()).filter(Boolean) : [];
      finalSubsections = [];
    }

    const newCategory = await Category.create({
      name: trimmedName,
      skills: finalSkills,
      subsections: finalSubsections,
    });

    res.status(201).json({ success: true, category: newCategory });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create category",
    });
  }
};

// Admin: Update a category
export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, skills, subsections } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({ success: false, message: "Category not found" });
      return;
    }

    if (name && name.trim()) {
      const trimmedName = name.trim();
      const existing = await Category.findOne({
        name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
        _id: { $ne: id }
      });
      if (existing) {
        res.status(400).json({ success: false, message: "Another category already has this name" });
        return;
      }
      category.name = trimmedName;
    }

    let finalSubsections: SubsectionInput[] = [];
    let hasSubsections = false;

    if (Array.isArray(subsections) && subsections.length > 0) {
      finalSubsections = subsections.map((sub: any) => ({
        name: String(sub.name || "").trim(),
        skills: Array.isArray(sub.skills) ? sub.skills.map((s: string) => s.trim()).filter(Boolean) : [],
      })).filter((sub: SubsectionInput) => sub.name);

      if (finalSubsections.length > 0) {
        hasSubsections = true;
      }
    }

    if (hasSubsections) {
      category.subsections = finalSubsections;
      const unionSet = new Set<string>();
      finalSubsections.forEach((sub: SubsectionInput) => sub.skills.forEach((s: string) => unionSet.add(s)));
      category.skills = Array.from(unionSet);
    } else {
      if (Array.isArray(skills)) {
        category.skills = skills.map((s: string) => s.trim()).filter(Boolean);
      }
      category.subsections = [];
    }

    await category.save();
    res.status(200).json({ success: true, category });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update category",
    });
  }
};

// Admin: Delete a category
export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: "Category not found" });
      return;
    }
    res.status(200).json({ success: true, message: "Category deleted successfully" });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete category",
    });
  }
};

// Database seed function 
export const seedDefaultCategories = async (): Promise<void> => {
  // Default categories removed, will be added manually via DB.
};
