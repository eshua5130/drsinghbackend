import { Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import Role from "../models/Role";
import type { IRole } from "../models/Role";
import JobseekerProfile from "../models/JobseekerProfile";
import generateToken from "../utils/generateToken";
import { AuthRequest } from "../types";
import AgencyProfile from "../models/AgencyProfile";
import { sendEmailOtpViaMSG91 } from "../services/msg91";
import SignupOtp from "../models/SignupOtp";
import PasswordResetOtp from "../models/PasswordResetOtp";
import BlacklistedToken from "../models/BlacklistedToken";

// POST /api/auth/register-admin  — create first/additional admin using a secret key
export const registerAdmin = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { name, email, password, phone, adminSecret } = req.body as {
      name: string;
      email: string;
      password: string;
      phone?: string;
      adminSecret: string;
    };

    if (!name || !email || !password || !adminSecret) {
      res.status(400).json({
        success: false,
        message: "Name, email, password, and adminSecret are required",
      });
      return;
    }

    if (adminSecret !== process.env.ADMIN_REGISTRATION_SECRET) {
      res
        .status(403)
        .json({ success: false, message: "Invalid admin registration secret" });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, message: "Invalid email format" });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res
        .status(409)
        .json({ success: false, message: "Email already registered" });
      return;
    }

    if (phone) {
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(phone)) {
        res.status(400).json({ success: false, message: "Phone number must be exactly 10 digits" });
        return;
      }
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) {
        res.status(409).json({ success: false, message: "Phone number already in use" });
        return;
      }
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
      return;
    }

    // Check if a Super Admin already exists
    const superAdminRole = await Role.findOne({ name: "Super Admin" });
    const superAdminQuery: any[] = [{ adminRole: "superAdmin" }];
    if (superAdminRole) {
      superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
    }
    const existingSuperAdmin = await User.findOne({
      userType: "admin",
      $or: superAdminQuery,
    });
    if (existingSuperAdmin) {
      res.status(400).json({
        success: false,
        message: "A Super Admin already exists in the system. Only one Super Admin is allowed.",
      });
      return;
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      userType: "admin",
      status: "active",
      adminRole: superAdminRole ? superAdminRole._id.toString() : "superAdmin",
    });

    const token = generateToken({
      id: user._id.toString(),
      role: user.userType,
      email: user.email,
    });

    res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.userType,
      },
    });
  } catch (error) {
    console.error("RegisterAdmin error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/send-signup-otp
export const sendSignupOtp = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body as { email: string };
    if (!email) {
      res.status(400).json({ success: false, message: "Email is required" });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, message: "Invalid email format" });
      return;
    }

    // Check if email already registered
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ success: false, message: "Email already registered" });
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Save OTP to MongoDB with 5-minute expiration
    await SignupOtp.findOneAndUpdate(
      { email: email.toLowerCase() },
      { otp, createdAt: new Date() },
      { upsert: true, new: true }
    );

    try {
      await sendEmailOtpViaMSG91(email, otp);
    } catch (err: any) {
      console.warn(`[SIGNUP OTP MSG91 FALLBACK] Failed to send email via MSG91 for ${email}: ${err.message}. Falling back to console OTP.`);
    }

    // Log to console fallback (always logged so devs/testers can see it regardless of MSG91 state)
    console.log(`[SIGNUP OTP] Signup OTP for email (${email}): ${otp}`);

    res.status(200).json({ success: true, message: "Signup OTP sent successfully" });
  } catch (error) {
    console.error("sendSignupOtp error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/register  — jobseeker and student self-registration
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, phone, otp, portal } = req.body as {
      name?: string;
      email: string;
      password: string;
      phone?: string;
      otp: string;
      portal?: string;
    };

    if (!email || !password || !otp) {
      res.status(400).json({
        success: false,
        message: "Email, password, and OTP are required",
      });
      return;
    }

    const resolvedName = name?.trim() || email.split("@")[0] || "Jobseeker";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, message: "Invalid email format" });
      return;
    }

    // Verify OTP first from MongoDB
    const otpRecord = await SignupOtp.findOne({ email: email.toLowerCase() });
    
    if (!otpRecord || otpRecord.otp !== otp) {
      res.status(400).json({ success: false, message: "Invalid or expired OTP" });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res
        .status(409)
        .json({ success: false, message: "Email already registered" });
      return;
    }

    if (phone) {
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(phone)) {
        res.status(400).json({ success: false, message: "Phone number must be exactly 10 digits" });
        return;
      }
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) {
        res.status(409).json({ success: false, message: "Phone number already in use" });
        return;
      }
    }

    // Delete verified OTP record from MongoDB
    await SignupOtp.deleteOne({ email: email.toLowerCase() });

    const resolvedPortal = portal === "student" ? "student" : "jobseeker";

    const user = await User.create({
      name: resolvedName,
      email,
      password,
      phone,
      userType: resolvedPortal,
      status: "pending",
      isEmailVerified: true,
    });
    await JobseekerProfile.create({
      user: user._id,
      phone,
      registrationStep: 1,
      registrationCompleted: false,
    });

    const token = generateToken({
      id: user._id.toString(),
      role: user.userType,
      email: user.email,
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      success: true,
      message: "Account created. Please complete your registration.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.userType,
        status: "pending",
        isEmailVerified: true,
        registrationStep: 1,
        registrationCompleted: resolvedPortal === "student",
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, portal } = req.body as {
      email: string;
      password: string;
      portal: string;
    };

    if (!email || !password || !portal) {
      res.status(400).json({
        success: false,
        message: "Email, password, and portal are required",
      });
      return;
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      res.status(404).json({ success: false, message: "Account not found with this email address" });
      return;
    }

    // Enforce portal match — prevents a student logging into the agency portal
    const resolvedPortal = portal === "learner" ? "jobseeker" : portal;
    const displayPortal = portal === "student" ? "learner" : portal === "learner" ? "jobseeker" : portal;
    if (user.userType !== resolvedPortal) {
      res.status(403).json({
        success: false,
        message: `This account does not have access to the ${displayPortal} portal`,
      });
      return;
    }

    if (user.status === "suspended") {
      res.status(403).json({
        success: false,
        message: "Your account has been suspended. Contact admin.",
      });
      return;
    }

    // Pending jobseekers and students are allowed to log in so they can resume registration
    // or see the "Account Under Review" UI if they have completed registration.
    if (user.status === "pending") {
      if (user.userType !== "jobseeker" && user.userType !== "student") {
        res.status(403).json({
          success: false,
          message: "Your account is pending approval.",
        });
        return;
      }
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ success: false, message: "Incorrect password" });
      return;
    }

    const adminRoleId =
      user.userType === "admin" && user.adminRole
        ? user.adminRole.toString()
        : undefined;

    let orgId: string | undefined;
    if (user.userType === "agency") {
      const agencyProfile = await AgencyProfile.findOne({ user: user._id }).select("_id").lean();
      if (agencyProfile) orgId = agencyProfile._id.toString();
    }

    const token = generateToken({
      id: user._id.toString(),
      role: user.userType,
      email: user.email,
      adminRoleId,
      orgId,
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Resolve permissions for admin users
    let adminRoleName: string | undefined;
    let permissions: string[] = [];
    if (user.userType === "admin" && adminRoleId) {
      if (adminRoleId === "superAdmin") {
        adminRoleName = "Super Admin";
        permissions = ["all"]; // or specific full permissions list
      } else {
        const role = await Role.findById(adminRoleId)
          .select("name permissions")
          .lean();
        if (role) {
          adminRoleName = role.name;
          permissions = role.permissions;
        }
      }
    }

    let registrationStep: number | undefined;
    let registrationCompleted: boolean | undefined;
    if (user.userType === "jobseeker" || user.userType === "student") {
      const jsProfile = await JobseekerProfile.findOne({ user: user._id }).select("registrationStep registrationCompleted").lean();
      registrationStep = jsProfile?.registrationStep ?? 1;
      registrationCompleted = jsProfile?.registrationCompleted ?? (user.userType === "student");
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.userType,
        adminRole: adminRoleName,
        permissions,
        status: user.status,
        directJobpost: user.directJobpost ?? false,
        ...(registrationStep !== undefined && { registrationStep }),
        ...(registrationCompleted !== undefined && { registrationCompleted }),
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/auth/me  (protected)
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    let profile = null;
    if (user.userType === "student") {
      // Students share the JobseekerProfile schema so they get the full profile editor
      profile = await JobseekerProfile.findOne({ user: user._id });
      if (!profile) {
        // Auto-create with registrationCompleted: true so the wizard is never shown
        profile = await JobseekerProfile.create({
          user: user._id,
          registrationStep: 1,
          registrationCompleted: true,
          phone: user.phone,
        });
      }
    }
    if (user.userType === "agency")
      profile = await AgencyProfile.findOne({ user: user._id });
    if (user.userType === "jobseeker")
      profile = await JobseekerProfile.findOne({ user: user._id });

    let adminRoleName: string | undefined;
    let permissions: string[] = [];

    if (user.adminRole === "superAdmin") {
      adminRoleName = "Super Admin";
      permissions = ["all"];
    } else if (user.adminRole) {
      try {
        await user.populate("adminRole");
        const role = user.adminRole as unknown as IRole;
        if (role) {
          adminRoleName = role.name;
          permissions = role.permissions ?? [];
        }
      } catch (err) {
        console.error("Error populating adminRole:", err);
      }
    }

    const orgId =
      user.userType === "agency" && profile
        ? (profile as { _id: mongoose.Types.ObjectId })._id.toString()
        : undefined;

    const registrationStep =
      (user.userType === "jobseeker" || user.userType === "student") && profile
        ? (profile as any).registrationStep ?? 1
        : undefined;

    const registrationCompleted =
      (user.userType === "jobseeker" || user.userType === "student") && profile
        ? (profile as any).registrationCompleted ?? false
        : undefined;

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        username: user.username,
        role: user.userType,
        adminRole: adminRoleName,
        permissions,
        status: user.status,
        directJobpost: user.directJobpost ?? false,
        createdAt: user.createdAt,
        orgId,
        ...(registrationStep !== undefined && { registrationStep }),
        ...(registrationCompleted !== undefined && { registrationCompleted }),
      },
      profile,
    });
  } catch (error) {
    console.error("GetMe error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body as { email: string };

    if (!email) {
      res.status(400).json({ success: false, message: "Email is required" });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      const mockOtp = Math.floor(100000 + Math.random() * 900000).toString();
      console.log(`[DEV - USER NOT FOUND] Mock password reset OTP for unregistered email ${normalizedEmail}: ${mockOtp}`);
      res.status(200).json({
        success: true,
        message: "If that email is registered, an OTP has been sent",
      });
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP in MongoDB for 10 minutes
    await PasswordResetOtp.findOneAndUpdate(
      { email: normalizedEmail },
      { otp, createdAt: new Date() },
      { upsert: true, new: true }
    );

    console.log(`[DEV] Password reset OTP for ${normalizedEmail}: ${otp}`);

    try {
      await sendEmailOtpViaMSG91(normalizedEmail, otp);
    } catch (err: any) {
      console.warn("Failed to send forgot password email OTP:", err.message);
    }

    res.status(200).json({
      success: true,
      message: "If that email is registered, an OTP has been sent",
    });
  } catch (error) {
    console.error("ForgotPassword error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/verify-otp
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body as { email: string; otp: string };

    console.log("email", email);
    console.log("otp", otp);

    if (!email || !otp) {
      res
        .status(400)
        .json({ success: false, message: "Email and OTP are required" });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const otpRecord = await PasswordResetOtp.findOne({ email: normalizedEmail });

    if (!otpRecord) {
      res.status(400).json({ success: false, message: "Invalid or expired OTP" });
      return;
    }

    if (otpRecord.otp !== otp) {
      res.status(400).json({ success: false, message: "Invalid OTP" });
      return;
    }

    // Mark as verified in MongoDB by updating the value to "VERIFIED" and resetting TTL to 10 mins
    otpRecord.otp = "VERIFIED";
    otpRecord.createdAt = new Date();
    await otpRecord.save();

    res.status(200).json({ success: true, message: "OTP verified" });
  } catch (error) {
    console.error("VerifyOtp error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, newPassword } = req.body as {
      email: string;
      newPassword: string;
    };

    if (!email || !newPassword) {
      res.status(400).json({
        success: false,
        message: "Email and new password are required",
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const otpRecord = await PasswordResetOtp.findOne({ email: normalizedEmail });

    if (!otpRecord || otpRecord.otp !== "VERIFIED") {
      res.status(403).json({ success: false, message: "OTP not verified or expired" });
      return;
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    user.password = newPassword;
    await user.save();

    // Clear verification status from MongoDB
    await PasswordResetOtp.deleteOne({ email: normalizedEmail });

    res
      .status(200)
      .json({ success: true, message: "Password reset successful" });
  } catch (error) {
    console.error("ResetPassword error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/auth/change-password  (protected)
export const changePassword = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    if (!currentPassword || !newPassword) {
      res
        .status(400)
        .json({ success: false, message: "Both passwords are required" });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters",
      });
      return;
    }

    const user = await User.findById(req.user?.id).select("+password");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" });
      return;
    }

    user.password = newPassword;
    await user.save();

    res
      .status(200)
      .json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("ChangePassword error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const logout = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (token) {
      // Blacklist token in MongoDB (will automatically expire in 7 days via TTL)
      try {
        await BlacklistedToken.create({ token });
      } catch (dbErr) {
        console.warn("Failed to blacklist token in MongoDB:", dbErr);
      }
    }

    res.clearCookie("token", { httpOnly: true, sameSite: "strict" });
    res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
