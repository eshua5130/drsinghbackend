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
    try {
        const count = await Category_1.default.countDocuments();
        if (count > 0) {
            console.log("Categories collection already has records. Skipping default categories seeding.");
            return;
        }
        const defaultCategories = [
            {
                name: "Doctor",
                skills: [
                    "Case History taking", "Case file preparation", "Minor Surgeries", "Pus drainage",
                    "Trauma management", "Emergency case management", "CPR", "Resuscitation",
                    "Bone marrow aspiration", "Portable X-ray", "Ultrasonography", "Blood banking and cross matching",
                    "Wound Care", "Point of care Tests", "Arterial Blood Gas machine operation and interpretation of results",
                    "Spinal Fluid Withdrawal", "Chest wall tube insertion", "AETCOM course certification",
                    "IV fluid replacement therapy", "Medicine", "Surgery", "Obstetrics an Gynaecology",
                    "Orthopaedics", "Paediatrics", "Ophthalmology", "Otorhinolaryngology", "Anatomy",
                    "Physiology", "Biochemistry", "Pharmacology", "Forensic Medicine and Toxicology",
                    "Pathology", "Microbiology", "Haematology", "Public Health / Community Medicine",
                    "Emergency Medicine", "Radiodiagnosis and Imaging", "Transfusion Medicine/Blood Banking",
                    "Anaesthesiology", "Radiotherapy", "Biopsy", "Ultrasound guided biopsy", "Endoscopy",
                    "Haemodialysis", "Cauterization", "Pain management", "Palliative Care", "Others"
                ],
                subsections: [
                    {
                        name: "Basic Medical Skills",
                        skills: [
                            "Case History taking", "Case file preparation", "Minor Surgeries", "Pus drainage",
                            "Trauma management", "Emergency case management", "CPR", "Resuscitation",
                            "Bone marrow aspiration", "Portable X-ray", "Ultrasonography", "Blood banking and cross matching",
                            "Wound Care", "Point of care Tests", "Arterial Blood Gas machine operation and interpretation of results",
                            "Spinal Fluid Withdrawal", "Chest wall tube insertion", "AETCOM course certification",
                            "IV fluid replacement therapy", "Others"
                        ]
                    },
                    {
                        name: "PG Specialization Disciplines",
                        skills: [
                            "Medicine", "Surgery", "Obstetrics an Gynaecology", "Orthopaedics", "Paediatrics",
                            "Ophthalmology", "Otorhinolaryngology", "Anatomy", "Physiology", "Biochemistry",
                            "Pharmacology", "Forensic Medicine and Toxicology", "Pathology", "Microbiology",
                            "Haematology", "Public Health / Community Medicine", "Emergency Medicine",
                            "Radiodiagnosis and Imaging", "Transfusion Medicine/Blood Banking", "Anaesthesiology",
                            "Radiotherapy"
                        ]
                    },
                    {
                        name: "Specialist Skills",
                        skills: [
                            "Trauma management", "Emergency case management", "CPR", "Resuscitation",
                            "Bone marrow aspiration", "Biopsy", "Ultrasound guided biopsy", "Portable X-ray",
                            "Ultrasonography", "Endoscopy", "Blood banking and cross matching", "Haemodialysis",
                            "Cauterization", "Wound Care", "Spinal Fluid Withdrawal", "Chest wall tube insertion",
                            "Pain management", "Palliative Care", "Others"
                        ]
                    }
                ]
            },
            {
                name: "Scientific positions",
                skills: [
                    "MSc (life Sciences) or Equivalent", "MSc (Biology) or Equivalent", "MSc (General) or Equivalent",
                    "MSc (Zoology) or Equivalent", "MSc (Botany) or Equivalent", "MSc (Medical Microbiology) or Equivalent",
                    "MSc (Biochemistry) or Equivalent", "MSc (Chemistry) or Equivalent",
                    "Masters Course in Biotech/Mol Biology/Genetics/ or Equivalent",
                    "Master in Pharmacology/Pharmacy/Pharmacognosy", "Master in Veterinary sciences",
                    "Master in Dental surgery", "Microscopy", "Staining of microorganisms or tissue cells",
                    "Operating weighing balance for chemical weighing in micrograms",
                    "Preparation of Standard Operating Procedures", "Preparation of Buffers",
                    "Handling and minor repair of micropipettes", "Autoclaving", "Manual Method of DNA extraction",
                    "Tests for Antigen and antibody reaction", "ELISA", "PCR", "Gradient PCR", "Droplet PCR",
                    "Preparation of Agarose Gels", "Gel Electrophoresis of DNA", "Culture of Bacteria",
                    "Tissue culture", "Use of Foetal Calf Serum", "Denaturation of Complement", "Primer designing",
                    "Probe designing", "Checker-board Method of titration", "Protein purification",
                    "Antigen Coating on Solid phases", "Dialysis", "PCR amplicon extraction from Gel",
                    "Whole Genome Sequencing", "Others"
                ],
                subsections: [
                    {
                        name: "Essential Qualifications",
                        skills: [
                            "MSc (life Sciences) or Equivalent", "MSc (Biology) or Equivalent", "MSc (General) or Equivalent",
                            "MSc (Zoology) or Equivalent", "MSc (Botany) or Equivalent", "MSc (Medical Microbiology) or Equivalent",
                            "MSc (Biochemistry) or Equivalent", "MSc (Chemistry) or Equivalent",
                            "Masters Course in Biotech/Mol Biology/Genetics/ or Equivalent",
                            "Master in Pharmacology/Pharmacy/Pharmacognosy", "Master in Veterinary sciences",
                            "Master in Dental surgery", "Others"
                        ]
                    },
                    {
                        name: "Scientific Skills",
                        skills: [
                            "Microscopy", "Staining of microorganisms or tissue cells",
                            "Operating weighing balance for chemical weighing in micrograms",
                            "Preparation of Standard Operating Procedures", "Preparation of Buffers",
                            "Handling and minor repair of micropipettes", "Autoclaving", "Manual Method of DNA extraction",
                            "Tests for Antigen and antibody reaction", "ELISA", "PCR", "Gradient PCR", "Droplet PCR",
                            "Preparation of Agarose Gels", "Gel Electrophoresis of DNA", "Culture of Bacteria",
                            "Tissue culture", "Use of Foetal Calf Serum", "Denaturation of Complement", "Primer designing",
                            "Probe designing", "Checker-board Method of titration", "Protein purification",
                            "Antigen Coating on Solid phases", "Dialysis", "PCR amplicon extraction from Gel",
                            "Whole Genome Sequencing", "Others"
                        ]
                    }
                ]
            },
            {
                name: "Nursing",
                skills: ["Patient Care", "OT Assistance", "ICU Nursing", "Wound Care", "Neonatology", "Dialysis Support"],
                subsections: []
            },
            {
                name: "Laboratory Technician",
                skills: ["Blood Sample Collection", "Pathology", "Hematology", "Biochemistry", "Microbiology", "Urine Analysis"],
                subsections: []
            },
            {
                name: "Laboratory Manager",
                skills: ["Lab Operations", "Inventory Management", "Quality Control", "Lab Safety", "Reporting", "Staff Scheduling"],
                subsections: []
            },
            {
                name: "Biomedical Engineer",
                skills: ["Equipment Calibration", "Medical Device Maintenance", "Troubleshooting", "Bio-instruments", "Safety Inspections"],
                subsections: []
            },
            {
                name: "Computer Operator",
                skills: [
                    "System Setup", "Routine Checks", "Performance Monitoring",
                    "Accurate data entry", "Digital Record Keeping", "File Management", "Document Storage",
                    "Word Processing", "Spreadsheets", "Presentations", "Formatting", "Report Generation"
                ],
                subsections: [
                    {
                        name: "System Operation",
                        skills: ["System Setup", "Routine Checks", "Performance Monitoring"]
                    },
                    {
                        name: "Data Handling",
                        skills: ["Accurate data entry", "Digital Record Keeping", "File Management", "Document Storage"]
                    },
                    {
                        name: "Office Applications",
                        skills: ["Word Processing", "Spreadsheets", "Presentations", "Formatting", "Report Generation"]
                    }
                ]
            },
            {
                name: "Software Engineer",
                skills: [
                    "React / Next.js", "HTML / CSS", "TypeScript", "Tailwind CSS",
                    "Node.js / Express", "Python", "SQL", "MongoDB", "GraphQL",
                    "Git / Version Control", "Docker", "AWS / GCP", "CI/CD"
                ],
                subsections: [
                    {
                        name: "Frontend",
                        skills: ["React / Next.js", "HTML / CSS", "TypeScript", "Tailwind CSS"]
                    },
                    {
                        name: "Backend",
                        skills: ["Node.js / Express", "Python", "SQL", "MongoDB", "GraphQL"]
                    },
                    {
                        name: "Tools & DevOps",
                        skills: ["Git / Version Control", "Docker", "AWS / GCP", "CI/CD"]
                    }
                ]
            }
        ];
        for (const cat of defaultCategories) {
            const existing = await Category_1.default.findOne({ name: cat.name });
            if (!existing) {
                await Category_1.default.create(cat);
            }
        }
        console.log("Database seeded with default professional categories, subsections, and skills (only missing ones seeded).");
    }
    catch (error) {
        console.error("Failed to seed default categories:", error);
    }
};
exports.seedDefaultCategories = seedDefaultCategories;
//# sourceMappingURL=categoryController.js.map