"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/user/userController");
const roleController_1 = require("../controllers/roleController");
const adminController_1 = require("../controllers/adminController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// All admin routes require a valid token AND admin role
router.use(auth_1.protect, (0, auth_1.requireRole)("admin"));
// Profile
router.put("/profile", adminController_1.updateAdminProfile);
// Stats — available to all admin roles
router.get("/stats", adminController_1.getAdminStats);
router.get("/dashboard", adminController_1.getAdminDashboard);
// Reports & Analytics — requires Reports & Analytics permission
router.get("/reports-analytics", (0, auth_1.requirePermission)("Reports & Analytics"), adminController_1.getReportsAnalytics);
// Payment Management — requires Payment Management permission
router.get("/payments", (0, auth_1.requirePermission)("Payment Management"), adminController_1.getPayments);
router.patch("/payments/:id/status", (0, auth_1.requirePermission)("Payment Management"), adminController_1.updatePaymentStatus);
router.patch("/payments/:id/refund", (0, auth_1.requirePermission)("Payment Management"), adminController_1.refundPayment);
router.patch("/payments/:id/refund/reject", (0, auth_1.requirePermission)("Payment Management"), adminController_1.rejectRefund);
// Role management — requires System Settings permission
router.get("/roles", (0, auth_1.requirePermission)("System Settings"), roleController_1.getRoles);
router.post("/roles", (0, auth_1.requirePermission)("System Settings"), roleController_1.createRole);
router.put("/roles/:id", (0, auth_1.requirePermission)("System Settings"), roleController_1.updateRole);
router.delete("/roles/:id", (0, auth_1.requirePermission)("System Settings"), roleController_1.deleteRole);
// User management — requires User Management permission
router.get("/users", (0, auth_1.requirePermission)("User Management"), userController_1.getUsers);
router.get("/users/:id", (0, auth_1.requirePermission)("User Management"), userController_1.getUserDetails);
router.post("/users", (0, auth_1.requirePermission)("User Management"), userController_1.createUser);
router.put("/users/:id", (0, auth_1.requirePermission)("User Management"), userController_1.updateUser);
router.patch("/users/:id/status", (0, auth_1.requirePermission)("User Management"), userController_1.updateUserStatus);
router.delete("/users/:id", (0, auth_1.requirePermission)("User Management"), userController_1.deleteUser);
exports.default = router;
//# sourceMappingURL=adminRoutes.js.map