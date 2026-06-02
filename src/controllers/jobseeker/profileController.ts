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

    const user = await User.findById(req.user!.id).select("name email").lean();

    const sortedExperience = sortExperience(profile.workExperience ?? []);

    res.json({
      success: true,
      profile: {
        ...profile,
        workExperience: sortedExperience,
        email: user?.email ?? "",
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

    const {
      firstName, lastName,
      fatherFirstName, fatherLastName,
      dateOfBirth, address, district, state,
      pinCode, socialCategory, bio, headline, location,
    } = req.body;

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

    await profile.save();

    // Sync display name on User doc
    if (firstName && lastName) {
      await User.findByIdAndUpdate(req.user!.id, {
        name: `${firstName} ${lastName}`.trim(),
      });
    }

    const user = await User.findById(req.user!.id).select("name email").lean();
    res.json({
      success: true,
      message: "Profile updated successfully",
      profile: { ...profile.toObject(), email: user?.email ?? "", name: user?.name ?? "" },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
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
