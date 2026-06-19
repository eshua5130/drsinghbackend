"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDefaultCategories = exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getSkillsByCategory = exports.getCategories = void 0;
const Category_1 = __importDefault(require("../models/Category"));
// Public: Get all categories with skills
const getCategories = async (req, res) => {
    try {
        const categories = await Category_1.default.find().sort({ name: 1 });
        res.status(200).json({ success: true, categories });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch categories",
        });
    }
};
exports.getCategories = getCategories;
// Public: Get skills by category name
const getSkillsByCategory = async (req, res) => {
    try {
        const { category } = req.query;
        if (!category) {
            res.status(400).json({ success: false, message: "Category query parameter is required" });
            return;
        }
        const matchedCategory = await Category_1.default.findOne({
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
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch skills by category",
        });
    }
};
exports.getSkillsByCategory = getSkillsByCategory;
// Admin: Create a new category
const createCategory = async (req, res) => {
    try {
        const { name, skills, subsections } = req.body;
        if (!name || !name.trim()) {
            res.status(400).json({ success: false, message: "Category name is required" });
            return;
        }
        const trimmedName = name.trim();
        const existing = await Category_1.default.findOne({ name: { $regex: new RegExp(`^${trimmedName}$`, "i") } });
        if (existing) {
            res.status(400).json({ success: false, message: "Category already exists" });
            return;
        }
        let finalSkills = [];
        let finalSubsections = [];
        let hasSubsections = false;
        if (Array.isArray(subsections) && subsections.length > 0) {
            finalSubsections = subsections.map((sub) => ({
                name: String(sub.name || "").trim(),
                skills: Array.isArray(sub.skills) ? sub.skills.map((s) => s.trim()).filter(Boolean) : [],
            })).filter((sub) => sub.name);
            if (finalSubsections.length > 0) {
                hasSubsections = true;
            }
        }
        if (hasSubsections) {
            // Collect union of all skills across subsections
            const unionSet = new Set();
            finalSubsections.forEach((sub) => sub.skills.forEach((s) => unionSet.add(s)));
            finalSkills = Array.from(unionSet);
        }
        else {
            finalSkills = Array.isArray(skills) ? skills.map((s) => s.trim()).filter(Boolean) : [];
            finalSubsections = [];
        }
        const newCategory = await Category_1.default.create({
            name: trimmedName,
            skills: finalSkills,
            subsections: finalSubsections,
        });
        res.status(201).json({ success: true, category: newCategory });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to create category",
        });
    }
};
exports.createCategory = createCategory;
// Admin: Update a category
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, skills, subsections } = req.body;
        const category = await Category_1.default.findById(id);
        if (!category) {
            res.status(404).json({ success: false, message: "Category not found" });
            return;
        }
        if (name && name.trim()) {
            const trimmedName = name.trim();
            const existing = await Category_1.default.findOne({
                name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
                _id: { $ne: id }
            });
            if (existing) {
                res.status(400).json({ success: false, message: "Another category already has this name" });
                return;
            }
            category.name = trimmedName;
        }
        let finalSubsections = [];
        let hasSubsections = false;
        if (Array.isArray(subsections) && subsections.length > 0) {
            finalSubsections = subsections.map((sub) => ({
                name: String(sub.name || "").trim(),
                skills: Array.isArray(sub.skills) ? sub.skills.map((s) => s.trim()).filter(Boolean) : [],
            })).filter((sub) => sub.name);
            if (finalSubsections.length > 0) {
                hasSubsections = true;
            }
        }
        if (hasSubsections) {
            category.subsections = finalSubsections;
            const unionSet = new Set();
            finalSubsections.forEach((sub) => sub.skills.forEach((s) => unionSet.add(s)));
            category.skills = Array.from(unionSet);
        }
        else {
            if (Array.isArray(skills)) {
                category.skills = skills.map((s) => s.trim()).filter(Boolean);
            }
            category.subsections = [];
        }
        await category.save();
        res.status(200).json({ success: true, category });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to update category",
        });
    }
};
exports.updateCategory = updateCategory;
// Admin: Delete a category
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Category_1.default.findByIdAndDelete(id);
        if (!deleted) {
            res.status(404).json({ success: false, message: "Category not found" });
            return;
        }
        res.status(200).json({ success: true, message: "Category deleted successfully" });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to delete category",
        });
    }
};
exports.deleteCategory = deleteCategory;
// Database seed function 
const seedDefaultCategories = async () => {
    // Default categories removed, will be added manually via DB.
};
exports.seedDefaultCategories = seedDefaultCategories;
//# sourceMappingURL=categoryController.js.map