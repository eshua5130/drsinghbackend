"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const categoryController_1 = require("../controllers/categoryController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Public: get categories
router.get("/", categoryController_1.getCategories);
router.get("/skills-by-category", categoryController_1.getSkillsByCategory);
// Admin: manage categories
router.post("/admin", auth_1.protect, (0, auth_1.requireRole)("admin"), categoryController_1.createCategory);
router.put("/admin/:id", auth_1.protect, (0, auth_1.requireRole)("admin"), categoryController_1.updateCategory);
router.delete("/admin/:id", auth_1.protect, (0, auth_1.requireRole)("admin"), categoryController_1.deleteCategory);
exports.default = router;
//# sourceMappingURL=categoryRoutes.js.map