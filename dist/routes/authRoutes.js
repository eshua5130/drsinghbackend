"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post("/register-admin", authController_1.registerAdmin);
router.post("/send-signup-otp", authController_1.sendSignupOtp);
router.post("/register", authController_1.register);
router.post("/login", authController_1.login);
router.get("/me", auth_1.protect, authController_1.getMe);
router.post("/change-password", auth_1.protect, authController_1.changePassword);
router.post("/forgot-password", authController_1.forgotPassword);
router.post("/verify-otp", authController_1.verifyOtp);
router.post("/reset-password", authController_1.resetPassword);
router.post("/logout", authController_1.logout);
exports.default = router;
//# sourceMappingURL=authRoutes.js.map