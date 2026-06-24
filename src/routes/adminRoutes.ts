import { Router } from "express";
import {
  getUsers,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser,
  getUserDetails,
} from "../controllers/user/userController";
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
} from "../controllers/roleController";
import { getAdminStats, getReportsAnalytics, getPayments, updatePaymentStatus, refundPayment, rejectRefund, getAdminDashboard, updateAdminProfile } from "../controllers/adminController";
import { protect, requireRole, requirePermission } from "../middleware/auth";

const router = Router();

// All admin routes require a valid token AND admin role
router.use(protect, requireRole("admin"));

// Profile
router.put("/profile", updateAdminProfile);

// Stats — available to all admin roles
router.get("/stats", getAdminStats);
router.get("/dashboard", getAdminDashboard);

// Reports & Analytics — requires Reports & Analytics permission
router.get("/reports-analytics", requirePermission("Reports & Analytics"), getReportsAnalytics);

// Payment Management — requires Payment Management permission
router.get("/payments", requirePermission("Payment Management"), getPayments);
router.patch("/payments/:id/status", requirePermission("Payment Management"), updatePaymentStatus);
router.patch("/payments/:id/refund", requirePermission("Payment Management"), refundPayment);
router.patch("/payments/:id/refund/reject", requirePermission("Payment Management"), rejectRefund);

// Role management — requires System Settings permission
router.get("/roles", requirePermission("System Settings"), getRoles);
router.post("/roles", requirePermission("System Settings"), createRole);
router.put("/roles/:id", requirePermission("System Settings"), updateRole);
router.delete("/roles/:id", requirePermission("System Settings"), deleteRole);

// User management — requires User Management permission
router.get("/users", requirePermission("User Management"), getUsers);
router.get("/users/:id", requirePermission("User Management"), getUserDetails);
router.post("/users", requirePermission("User Management"), createUser);
router.put("/users/:id", requirePermission("User Management"), updateUser);
router.patch("/users/:id/status", requirePermission("User Management"), updateUserStatus);
router.delete("/users/:id", requirePermission("User Management"), deleteUser);

export default router;
