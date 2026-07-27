import { Request, Response } from "express";
import User from "../../models/User";
import Role from "../../models/Role";
import AgencyProfile from "../../models/AgencyProfile";
import JobseekerProfile from "../../models/JobseekerProfile";
import Notification from "../../models/Notification";
import Enrollment from "../../models/Enrollment";
import Payment from "../../models/Payment";
import { UserRole, UserStatus, FRONTEND_ROLE_MAP } from "../../types";

// Maps frontend label → backend role, falls back to raw value if already a valid role
const resolveRole = (input: string): UserRole | null => {
  // Check direct map (e.g. "Company")
  if (FRONTEND_ROLE_MAP[input]) return FRONTEND_ROLE_MAP[input];

  // Check lowercase version (e.g. "company" -> "agency")
  const lowInput = input.toLowerCase();
  for (const [key, value] of Object.entries(FRONTEND_ROLE_MAP)) {
    if (key.toLowerCase() === lowInput) return value;
  }

  const validRoles: UserRole[] = ["admin", "agency", "student", "jobseeker"];
  if (validRoles.includes(lowInput as UserRole)) return lowInput as UserRole;
  return null;
};

// GET /api/admin/users
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userType,
      status,
      search,
      sort = "newest",
      page = "1",
      limit = "20",
    } = req.query as Record<string, string>;

    const filter: Record<string, any> = {};
    if (userType) {
      filter.userType = resolveRole(userType) ?? userType;
      if (filter.userType === "admin") {
        const superAdminRole = await Role.findOne({ name: "Super Admin" }).select("_id").lean();
        const excludeRoles = ["superAdmin"];
        if (superAdminRole) {
          excludeRoles.push(superAdminRole._id.toString());
        }
        filter.adminRole = { $nin: excludeRoles };
      }
    } else {
      filter.userType = { $ne: "admin" };
    }
    if (status) filter.status = status.toLowerCase();
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { username: { $regex: search, $options: "i" } },
      ];
    }

    // Sorting logic
    let sortObj: Record<string, any> = { createdAt: -1 };
    if (sort === "oldest") sortObj = { createdAt: 1 };
    else if (sort === "name") sortObj = { name: 1 };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);
    
    // Find users without automatic population first to avoid CastError on "superAdmin" strings
    const users = await User.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .select("-password");

    // Manually populate roles for users that have a valid ObjectId, skip "superAdmin"
    for (const user of users) {
      if (user.adminRole && user.adminRole !== "superAdmin") {
        try {
          await user.populate("adminRole", "name permissions phone");
        } catch (err) {
          console.error(`Failed to populate role for user ${user._id}:`, err);
        }
      }

      // Self-healing / synchronization of phone numbers between User & respective Profile
      try {
        let phone = user.phone;
        if (!phone) {
          if (user.userType === "student" || user.userType === "jobseeker") {
            const p = await JobseekerProfile.findOne({ user: user._id });
            if (p?.phone) {
              user.phone = p.phone;
              await user.save();
            }
          } else if (user.userType === "agency") {
            const p = await AgencyProfile.findOne({ user: user._id });
            if (p?.phone) {
              user.phone = p.phone;
              await user.save();
            }
          }
        } else {
          if (user.userType === "student" || user.userType === "jobseeker") {
            const p = await JobseekerProfile.findOne({ user: user._id });
            if (p && !p.phone) {
              p.phone = phone;
              await p.save();
            }
          } else if (user.userType === "agency") {
            const p = await AgencyProfile.findOne({ user: user._id });
            if (p && !p.phone) {
              p.phone = phone;
              await p.save();
            }
          }
        }
      } catch (err) {
        console.error(`Failed to sync phone for user ${user._id}:`, err);
      }
    }

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      users,
    });
  } catch (error) {
    console.error("getUsers error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/admin/users  — admin creates a student, agency, or another admin
export const createUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      fullName,
      email,
      phoneNumber,
      username,
      password,
      userType,
      status,
      companyName,
      adminRole,
      directJobpost,
    } = req.body as {
      fullName: string;
      email: string;
      phoneNumber?: string;
      username?: string;
      password: string;
      userType: string;
      status?: string;
      companyName?: string;
      adminRole?: string;
      directJobpost?: boolean;
    };
    const phone = phoneNumber;

    if (!fullName || !email || !password || !userType) {
      res
        .status(400)
        .json({
          success: false,
          message: "fullName, email, password and userType are required",
        });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, message: "Invalid email format" });
      return;
    }

    if (!phone) {
      res.status(400).json({ success: false, message: "Phone number is required" });
      return;
    }

    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phone)) {
      res.status(400).json({ success: false, message: "Phone number must be exactly 10 digits" });
      return;
    }

    const resolvedType = resolveRole(userType);
    if (!resolvedType) {
      res
        .status(400)
        .json({ success: false, message: `Invalid userType: ${userType}` });
      return;
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      res
        .status(409)
        .json({ success: false, message: "Email already registered" });
      return;
    }

    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      res
        .status(409)
        .json({ success: false, message: "Phone number already in use" });
      return;
    }

    if (username) {
      const existingUsername = await User.findOne({ username });
      if (existingUsername) {
        res
          .status(409)
          .json({ success: false, message: "Username already taken" });
        return;
      }
    }

    // Validate adminRole when creating an admin user
    let resolvedAdminRole: string | undefined;
    if (resolvedType === "admin" && adminRole) {
      const superAdminRole = await Role.findOne({ name: "Super Admin" });
      const isSuperAdminRole = adminRole === "superAdmin" || (superAdminRole && adminRole === superAdminRole._id.toString());

      if (isSuperAdminRole) {
        // Check if a Super Admin already exists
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
        resolvedAdminRole = superAdminRole ? superAdminRole._id.toString() : "superAdmin";
      } else {
        const role = await Role.findById(adminRole);
        if (!role) {
          res.status(400).json({
            success: false,
            message: "Specified admin role not found",
          });
          return;
        }
        resolvedAdminRole = adminRole;
      }
    }

    const userStatus: UserStatus =
      (status?.toLowerCase() as UserStatus) || "active";
    const user = await User.create({
      name: fullName,
      email,
      password,
      phone,
      username,
      userType: resolvedType,
      status: userStatus,
      ...(resolvedAdminRole && { adminRole: resolvedAdminRole }),
      directJobpost: resolvedType === "agency" ? !!directJobpost : false,
    });

    // Auto-create profile
    if (resolvedType === "student") {
      // Students share the JobseekerProfile schema; registrationCompleted: true bypasses wizard
      await JobseekerProfile.create({ user: user._id, phone, registrationStep: 1, registrationCompleted: true });
    } else if (resolvedType === "agency") {
      await AgencyProfile.create({
        user: user._id,
        companyName: companyName || fullName,
        phone,
      });
    } else if (resolvedType === "jobseeker") {
      await JobseekerProfile.create({ user: user._id, phone });
    }

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        userType: user.userType,
        status: user.status,
        directJobpost: user.directJobpost,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("createUser error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PUT /api/admin/users/:id  — update name, email, phone, username, status, adminRole
export const updateUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { fullName, email, phone, phoneNumber, username, status, adminRole, directJobpost, userType } = req.body as {
      fullName?: string;
      email?: string;
      phone?: string;
      phoneNumber?: string;
      username?: string;
      status?: string;
      adminRole?: string;
      directJobpost?: boolean;
      userType?: string;
    };

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    const oldStatus = user.status;

    if (fullName) user.name = fullName;

    if (userType && userType !== user.userType) {
      const authReq = req as any;
      const reqUser = authReq.user;
      
      let isSuperAdmin = false;
      if (reqUser?.role === "superAdmin" || reqUser?.adminRoleId === "superAdmin") {
        isSuperAdmin = true;
      } else if (reqUser?.adminRoleId) {
        const roleObj = await Role.findById(reqUser.adminRoleId).select("name permissions").lean();
        if (roleObj && (roleObj.name === "Super Admin" || (roleObj.permissions && roleObj.permissions.includes("all")))) {
          isSuperAdmin = true;
        }
      }
      
      if (!isSuperAdmin) {
        res.status(403).json({ success: false, message: "Only Super Admins can change user roles." });
        return;
      }

      const resolvedType = resolveRole(userType);
      if (resolvedType) {
        user.userType = resolvedType;
      } else {
        res.status(400).json({ success: false, message: `Invalid userType: ${userType}` });
        return;
      }
    }

    const resolvedPhone = phone || phoneNumber;
    if (resolvedPhone !== undefined) {
      if (!resolvedPhone.trim()) {
        res.status(400).json({ success: false, message: "Phone number cannot be empty" });
        return;
      }
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(resolvedPhone)) {
        res.status(400).json({ success: false, message: "Phone number must be exactly 10 digits" });
        return;
      }
      const existingPhone = await User.findOne({ phone: resolvedPhone, _id: { $ne: id } });
      if (existingPhone) {
        res.status(409).json({ success: false, message: "Phone number already in use" });
        return;
      }

      user.phone = resolvedPhone;
      try {
        if (user.userType === "student" || user.userType === "jobseeker") {
          await JobseekerProfile.findOneAndUpdate({ user: user._id }, { phone: resolvedPhone });
        } else if (user.userType === "agency") {
          await AgencyProfile.findOneAndUpdate({ user: user._id }, { phone: resolvedPhone });
        }
      } catch (err) {
        console.error(`Failed to sync updated phone for user ${user._id} to profile:`, err);
      }
    }
    if (email && email !== user.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ success: false, message: "Invalid email format" });
        return;
      }
      const taken = await User.findOne({ email });
      if (taken) {
        res
          .status(409)
          .json({ success: false, message: "Email already in use" });
        return;
      }
      user.email = email;
    }
    if (username && username !== user.username) {
      const taken = await User.findOne({ username });
      if (taken) {
        res
          .status(409)
          .json({ success: false, message: "Username already taken" });
        return;
      }
      user.username = username;
    }
    if (status) {
      const validStatuses: UserStatus[] = ["active", "pending", "suspended"];
      const s = status.toLowerCase() as UserStatus;
      if (!validStatuses.includes(s)) {
        res.status(400).json({ success: false, message: "Invalid status" });
        return;
      }
      if (s === "active" && (user.userType === "jobseeker" || user.userType === "student")) {
        const profile = await JobseekerProfile.findOne({ user: user._id });
        if (!profile || !profile.registrationCompleted) {
          res.status(400).json({
            success: false,
            message: `Cannot approve ${user.userType}. The registration process must be completed first.`,
          });
          return;
        }

        const registrationPayments = await Payment.find({
          user: user._id,
          type: "registration",
          status: "verified"
        });
        const totalPaid = registrationPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
        const REQUIRED_FEE = 1180;
        if (totalPaid < REQUIRED_FEE) {
          res.status(400).json({
            success: false,
            message: `Cannot approve ${user.userType}. User has only paid ₹${totalPaid} of ₹${REQUIRED_FEE}.`,
          });
          return;
        }
      }
      user.status = s;
    }

    // Update adminRole if user is an admin
    if (adminRole !== undefined && user.userType === "admin") {
      if (adminRole === "") {
        (user as any).adminRole = null;
      } else {
        const superAdminRole = await Role.findOne({ name: "Super Admin" });
        const isSuperAdminRole = adminRole === "superAdmin" || (superAdminRole && adminRole === superAdminRole._id.toString());

        if (isSuperAdminRole) {
          // Check if a Super Admin already exists other than the current user being updated
          const superAdminQuery: any[] = [{ adminRole: "superAdmin" }];
          if (superAdminRole) {
            superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
          }
          const existingSuperAdmin = await User.findOne({
            _id: { $ne: id },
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
          (user as any).adminRole = superAdminRole ? superAdminRole._id.toString() : "superAdmin";
        } else {
          const role = await Role.findById(adminRole);
          if (!role) {
            res.status(400).json({ success: false, message: "Specified admin role not found" });
            return;
          }
          (user as any).adminRole = adminRole;
        }
      }
    }

    if (directJobpost !== undefined && user.userType === "agency") {
      (user as any).directJobpost = !!directJobpost;
    }

    await user.save();

    // Send notification if a jobseeker's status transitions to active
    if (user.status === "active" && oldStatus !== "active" && user.userType === "jobseeker") {
      try {
        await Notification.create({
          recipient: user._id,
          type: "update",
          title: "Registration Approved",
          description: "Your profile registration has been approved. You can now access and apply for all active jobs!",
        });
      } catch (err) {
        console.error("Error creating registration approved notification:", err);
      }
    }

    // Safely populate if not superAdmin
    if (user.adminRole && user.adminRole !== "superAdmin") {
      try {
        await user.populate("adminRole", "name permissions");
      } catch (err) {
        console.error("Error populating adminRole in updateUser:", err);
      }
    }

    const populated = user;

    res.status(200).json({
      success: true,
      message: "User updated",
      user: {
        id: populated._id,
        name: populated.name,
        email: populated.email,
        username: populated.username,
        phone: populated.phone,
        userType: populated.userType,
        adminRole: populated.adminRole === "superAdmin" ? "Super Admin" : (populated.adminRole as any)?.name,
        status: populated.status,
        directJobpost: populated.directJobpost,
      },
    });
  } catch (error) {
    console.error("updateUser error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /api/admin/users/:id/status  — quick status toggle
export const updateUserStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status: string };

    const validStatuses: UserStatus[] = ["active", "pending", "suspended"];
    const s = status?.toLowerCase() as UserStatus;
    if (!validStatuses.includes(s)) {
      res
        .status(400)
        .json({
          success: false,
          message: "Status must be active, pending, or suspended",
        });
      return;
    }

    const oldUser = await User.findById(id);
    const oldStatus = oldUser ? oldUser.status : null;

    if (s === "active" && oldUser && (oldUser.userType === "jobseeker" || oldUser.userType === "student")) {
      const profile = await JobseekerProfile.findOne({ user: id });
      if (!profile || !profile.registrationCompleted) {
        res.status(400).json({
          success: false,
          message: `Cannot approve ${oldUser.userType}. The registration process must be completed first.`,
        });
        return;
      }

      const registrationPayments = await Payment.find({
        user: id,
        type: "registration",
        status: "verified"
      });
      const totalPaid = registrationPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const REQUIRED_FEE = 1180;
      if (totalPaid < REQUIRED_FEE) {
        res.status(400).json({
          success: false,
          message: `Cannot approve ${oldUser.userType}. User has only paid ₹${totalPaid} of ₹${REQUIRED_FEE}.`,
        });
        return;
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      { status: s },
      { new: true },
    ).select("-password");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    // Send notification if a jobseeker's status transitions to active
    if (user.status === "active" && oldStatus !== "active" && user.userType === "jobseeker") {
      try {
        await Notification.create({
          recipient: user._id,
          type: "update",
          title: "Registration Approved",
          description: "Your profile registration has been approved. You can now access and apply for all active jobs!",
        });
      } catch (err) {
        console.error("Error creating registration approved notification in status update:", err);
      }
    }

    res
      .status(200)
      .json({ success: true, message: `User status set to ${s}`, user });
  } catch (error) {
    console.error("updateUserStatus error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/admin/users/:id
export const deleteUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    // Remove associated profile
    if (user.userType === "student" || user.userType === "jobseeker")
      await JobseekerProfile.deleteOne({ user: id });
    if (user.userType === "agency") await AgencyProfile.deleteOne({ user: id });

    await user.deleteOne();

    res
      .status(200)
      .json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    console.error("deleteUser error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/admin/users/:id — view detailed user account and profile
export const getUserDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("-password");
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    let profile: any = null;
    if (user.userType === "student") {
      // Students share the JobseekerProfile schema; also include enrollment info
      const sp = await JobseekerProfile.findOne({ user: id }).lean();
      const enrollments = await Enrollment.find({ studentId: id }).populate("courseId", "title type").lean();
      profile = {
        ...sp,
        enrollments: enrollments.map((e: any) => ({
          _id: e._id.toString(),
          progress: e.progress,
          status: e.status,
          courseId: e.courseId?._id?.toString() ?? "",
          courseTitle: e.courseId?.title ?? "Unknown Course",
          courseType: e.courseId?.type ?? "Course"
        }))
      };
    } else if (user.userType === "agency") {
      profile = await AgencyProfile.findOne({ user: id });
    } else if (user.userType === "jobseeker") {
      profile = await JobseekerProfile.findOne({ user: id });
    }

    let adminRoleName: string | undefined;
    if (user.userType === "admin" && user.adminRole) {
      if (user.adminRole.toString() === "superAdmin") {
        adminRoleName = "Super Admin";
      } else {
        const role = await Role.findById(user.adminRole);
        if (role) {
          adminRoleName = role.name;
        }
      }
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        userType: user.userType,
        adminRole: adminRoleName || user.adminRole,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      profile,
    });
  } catch (error) {
    console.error("getUserDetails error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
