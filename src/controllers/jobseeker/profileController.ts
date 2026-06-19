import { Response } from "express";
import { AuthRequest } from "../../types";
import JobseekerProfile from "../../models/JobseekerProfile";
import User from "../../models/User";
import { getProfile, sortExperience, maybeUpload } from "./helpers";

// ─── GET /api/jobseeker/profile ──────────────────────────────────────────────
export const getJobseekerProfile = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const profile = await JobseekerProfile.findOne({ user: req.user!.id }).lean();
    if (!profile) {
      res.status(404).json({ success: false, message: "Profile not found" });
      return;
    }

    const user = await User.findById(req.user!.id).select("name email isEmailVerified").lean();

    const sortedExperience = sortExperience(profile.workExperience ?? []);

    res.json({
      success: true,
      profile: {
        ...profile,
        workExperience: sortedExperience,
        email: user?.email ?? "",
        isEmailVerified: user?.isEmailVerified ?? false,
        name:  user?.name  ?? "",
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── PATCH /api/jobseeker/profile ────────────────────────────────────────────
export const updateProfile = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const profile = await getProfile(req.user!.id);
    if (!profile) {
      res.status(404).json({ success: false, message: "Profile not found" });
      return;
    }

    const userDoc = await User.findById(req.user!.id);
    if (!userDoc) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const {
      firstName, lastName,
      fatherFirstName, fatherLastName,
      dateOfBirth, address, district, state,
      pinCode, socialCategory, bio, headline, location,
      email, isEmailVerified,
    } = req.body;

    // Handle email update check
    if (email && email.trim().toLowerCase() !== userDoc.email) {
      if (!isEmailVerified && !userDoc.isEmailVerified) {
        res.status(400).json({ success: false, message: "Please verify your new email first" });
        return;
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ success: false, message: "Invalid email format" });
        return;
      }

      const taken = await User.findOne({ email: email.trim().toLowerCase(), _id: { $ne: req.user!.id } });
      if (taken) {
        res.status(409).json({ success: false, message: "Email already in use" });
        return;
      }

      userDoc.email = email.trim().toLowerCase();
      userDoc.isEmailVerified = true;
      await userDoc.save();
    }

    // Photo upload (optional)
    const photoUrl = await maybeUpload(
      (req.files as any)?.photo?.[0],
      "jobseeker/photos",
    );

    Object.assign(profile, {
      ...(firstName      !== undefined && { firstName }),
      ...(lastName       !== undefined && { lastName }),
      ...(fatherFirstName !== undefined && { fatherFirstName }),
      ...(fatherLastName  !== undefined && { fatherLastName }),
      ...(dateOfBirth    !== undefined && { dateOfBirth }),
      ...(address        !== undefined && { address }),
      ...(district       !== undefined && { district }),
      ...(state          !== undefined && { state }),
      ...(pinCode        !== undefined && { pinCode }),
      ...(socialCategory !== undefined && { socialCategory }),
      ...(bio            !== undefined && { bio }),
      ...(headline       !== undefined && { headline }),
      ...(location       !== undefined && { location }),
      ...(photoUrl                     && { photoUrl }),
    });

    // Automatically fix any corrupted workExperience data in the database that was causing validation errors
    if (profile.workExperience && Array.isArray(profile.workExperience)) {
      profile.workExperience.forEach((exp: any) => {
        if (exp.description && Array.isArray(exp.description)) {
          // Flatten any nested arrays and convert everything to string
          exp.description = exp.description.flat(Infinity).map(String);
        }
      });
      profile.markModified("workExperience");
    }

    await profile.save();

    // Sync display name on User doc
    if (firstName !== undefined || lastName !== undefined) {
      const fName = firstName !== undefined ? firstName : (profile.firstName || "");
      const lName = lastName !== undefined ? lastName : (profile.lastName || "");
      userDoc.name = `${fName} ${lName}`.trim();
      await userDoc.save();
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      profile: {
        ...profile.toObject(),
        email: userDoc.email,
        isEmailVerified: userDoc.isEmailVerified,
        name: userDoc.name
      },
    });
  } catch (err: any) {
    console.error("Update profile error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err?.message || String(err) });
  }
};

// ─── POST /api/jobseeker/profile/change-password ─────────────────────────────
export const changePassword = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findById(req.user!.id).select("+password");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, message: "Current and new password are required" });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ success: false, message: "New password must be at least 6 characters" });
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(401).json({ success: false, message: "Current password is incorrect" });
      return;
    }

    user.password = newPassword; // hashed by pre-save hook
    await user.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
