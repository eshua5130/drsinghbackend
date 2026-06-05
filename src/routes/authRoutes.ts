import { Router } from "express";
import { register, registerAdmin, login, getMe, changePassword, forgotPassword, verifyOtp, resetPassword, logout, sendSignupOtp } from "../controllers/authController";
import { protect } from "../middleware/auth";

const router = Router();

router.post("/register-admin", registerAdmin);
router.post("/send-signup-otp", sendSignupOtp);
router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);
router.post("/logout", logout);

export default router;
