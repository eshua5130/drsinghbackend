"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserDetails = exports.deleteUser = exports.updateUserStatus = exports.updateUser = exports.createUser = exports.getUsers = void 0;
const User_1 = __importDefault(require("../../models/User"));
const Role_1 = __importDefault(require("../../models/Role"));
const AgencyProfile_1 = __importDefault(require("../../models/AgencyProfile"));
const JobseekerProfile_1 = __importDefault(require("../../models/JobseekerProfile"));
const Notification_1 = __importDefault(require("../../models/Notification"));
const Enrollment_1 = __importDefault(require("../../models/Enrollment"));
const Payment_1 = __importDefault(require("../../models/Payment"));
const types_1 = require("../../types");
// Maps frontend label → backend role, falls back to raw value if already a valid role
const resolveRole = (input) => {
    // Check direct map (e.g. "Company")
    if (types_1.FRONTEND_ROLE_MAP[input])
        return types_1.FRONTEND_ROLE_MAP[input];
    // Check lowercase version (e.g. "company" -> "agency")
    const lowInput = input.toLowerCase();
    for (const [key, value] of Object.entries(types_1.FRONTEND_ROLE_MAP)) {
        if (key.toLowerCase() === lowInput)
            return value;
    }
    const validRoles = ["admin", "agency", "student", "jobseeker"];
    if (validRoles.includes(lowInput))
        return lowInput;
    return null;
};
// GET /api/admin/users
const getUsers = async (req, res) => {
    try {
        const { userType, status, search, sort = "newest", page = "1", limit = "20", } = req.query;
        const filter = {};
        if (userType) {
            filter.userType = resolveRole(userType) ?? userType;
            if (filter.userType === "admin") {
                const superAdminRole = await Role_1.default.findOne({ name: "Super Admin" }).select("_id").lean();
                const excludeRoles = ["superAdmin"];
                if (superAdminRole) {
                    excludeRoles.push(superAdminRole._id.toString());
                }
                filter.adminRole = { $nin: excludeRoles };
            }
        }
        else {
            filter.userType = { $ne: "admin" };
        }
        if (status)
            filter.status = status.toLowerCase();
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { username: { $regex: search, $options: "i" } },
            ];
        }
        // Sorting logic
        let sortObj = { createdAt: -1 };
        if (sort === "oldest")
            sortObj = { createdAt: 1 };
        else if (sort === "name")
            sortObj = { name: 1 };
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const total = await User_1.default.countDocuments(filter);
        // Find users without automatic population first to avoid CastError on "superAdmin" strings
        const users = await User_1.default.find(filter)
            .sort(sortObj)
            .skip(skip)
            .limit(parseInt(limit))
            .select("-password");
        // Manually populate roles for users that have a valid ObjectId, skip "superAdmin"
        for (const user of users) {
            if (user.adminRole && user.adminRole !== "superAdmin") {
                try {
                    await user.populate("adminRole", "name permissions phone");
                }
                catch (err) {
                    console.error(`Failed to populate role for user ${user._id}:`, err);
                }
            }
            // Self-healing / synchronization of phone numbers between User & respective Profile
            try {
                let phone = user.phone;
                if (!phone) {
                    if (user.userType === "student" || user.userType === "jobseeker") {
                        const p = await JobseekerProfile_1.default.findOne({ user: user._id });
                        if (p?.phone) {
                            user.phone = p.phone;
                            await user.save();
                        }
                    }
                    else if (user.userType === "agency") {
                        const p = await AgencyProfile_1.default.findOne({ user: user._id });
                        if (p?.phone) {
                            user.phone = p.phone;
                            await user.save();
                        }
                    }
                }
                else {
                    if (user.userType === "student" || user.userType === "jobseeker") {
                        const p = await JobseekerProfile_1.default.findOne({ user: user._id });
                        if (p && !p.phone) {
                            p.phone = phone;
                            await p.save();
                        }
                    }
                    else if (user.userType === "agency") {
                        const p = await AgencyProfile_1.default.findOne({ user: user._id });
                        if (p && !p.phone) {
                            p.phone = phone;
                            await p.save();
                        }
                    }
                }
            }
            catch (err) {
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
    }
    catch (error) {
        console.error("getUsers error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getUsers = getUsers;
// POST /api/admin/users  — admin creates a student, agency, or another admin
const createUser = async (req, res) => {
    try {
        const { fullName, email, phoneNumber, username, password, userType, status, companyName, adminRole, directJobpost, } = req.body;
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
        const existingEmail = await User_1.default.findOne({ email });
        if (existingEmail) {
            res
                .status(409)
                .json({ success: false, message: "Email already registered" });
            return;
        }
        const existingPhone = await User_1.default.findOne({ phone });
        if (existingPhone) {
            res
                .status(409)
                .json({ success: false, message: "Phone number already in use" });
            return;
        }
        if (username) {
            const existingUsername = await User_1.default.findOne({ username });
            if (existingUsername) {
                res
                    .status(409)
                    .json({ success: false, message: "Username already taken" });
                return;
            }
        }
        // Validate adminRole when creating an admin user
        let resolvedAdminRole;
        if (resolvedType === "admin" && adminRole) {
            const superAdminRole = await Role_1.default.findOne({ name: "Super Admin" });
            const isSuperAdminRole = adminRole === "superAdmin" || (superAdminRole && adminRole === superAdminRole._id.toString());
            if (isSuperAdminRole) {
                // Check if a Super Admin already exists
                const superAdminQuery = [{ adminRole: "superAdmin" }];
                if (superAdminRole) {
                    superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
                }
                const existingSuperAdmin = await User_1.default.findOne({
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
            }
            else {
                const role = await Role_1.default.findById(adminRole);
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
        const userStatus = status?.toLowerCase() || "active";
        const user = await User_1.default.create({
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
            await JobseekerProfile_1.default.create({ user: user._id, phone, registrationStep: 1, registrationCompleted: true });
        }
        else if (resolvedType === "agency") {
            await AgencyProfile_1.default.create({
                user: user._id,
                companyName: companyName || fullName,
                phone,
            });
        }
        else if (resolvedType === "jobseeker") {
            await JobseekerProfile_1.default.create({ user: user._id, phone });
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
    }
    catch (error) {
        console.error("createUser error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.createUser = createUser;
// PUT /api/admin/users/:id  — update name, email, phone, username, status, adminRole
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { fullName, email, phone, phoneNumber, username, status, adminRole, directJobpost, userType } = req.body;
        const user = await User_1.default.findById(id);
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        const oldStatus = user.status;
        if (fullName)
            user.name = fullName;
        if (userType && userType !== user.userType) {
            const authReq = req;
            const reqUser = authReq.user;
            let isSuperAdmin = false;
            if (reqUser?.role === "superAdmin" || reqUser?.adminRoleId === "superAdmin") {
                isSuperAdmin = true;
            }
            else if (reqUser?.adminRoleId) {
                const roleObj = await Role_1.default.findById(reqUser.adminRoleId).select("name permissions").lean();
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
            }
            else {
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
            const existingPhone = await User_1.default.findOne({ phone: resolvedPhone, _id: { $ne: id } });
            if (existingPhone) {
                res.status(409).json({ success: false, message: "Phone number already in use" });
                return;
            }
            user.phone = resolvedPhone;
            try {
                if (user.userType === "student" || user.userType === "jobseeker") {
                    await JobseekerProfile_1.default.findOneAndUpdate({ user: user._id }, { phone: resolvedPhone });
                }
                else if (user.userType === "agency") {
                    await AgencyProfile_1.default.findOneAndUpdate({ user: user._id }, { phone: resolvedPhone });
                }
            }
            catch (err) {
                console.error(`Failed to sync updated phone for user ${user._id} to profile:`, err);
            }
        }
        if (email && email !== user.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                res.status(400).json({ success: false, message: "Invalid email format" });
                return;
            }
            const taken = await User_1.default.findOne({ email });
            if (taken) {
                res
                    .status(409)
                    .json({ success: false, message: "Email already in use" });
                return;
            }
            user.email = email;
        }
        if (username && username !== user.username) {
            const taken = await User_1.default.findOne({ username });
            if (taken) {
                res
                    .status(409)
                    .json({ success: false, message: "Username already taken" });
                return;
            }
            user.username = username;
        }
        if (status) {
            const validStatuses = ["active", "pending", "suspended"];
            const s = status.toLowerCase();
            if (!validStatuses.includes(s)) {
                res.status(400).json({ success: false, message: "Invalid status" });
                return;
            }
            if (s === "active" && (user.userType === "jobseeker" || user.userType === "student")) {
                const profile = await JobseekerProfile_1.default.findOne({ user: user._id });
                if (!profile || !profile.registrationCompleted) {
                    res.status(400).json({
                        success: false,
                        message: `Cannot approve ${user.userType}. The registration process must be completed first.`,
                    });
                    return;
                }
                const registrationPayments = await Payment_1.default.find({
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
                user.adminRole = null;
            }
            else {
                const superAdminRole = await Role_1.default.findOne({ name: "Super Admin" });
                const isSuperAdminRole = adminRole === "superAdmin" || (superAdminRole && adminRole === superAdminRole._id.toString());
                if (isSuperAdminRole) {
                    // Check if a Super Admin already exists other than the current user being updated
                    const superAdminQuery = [{ adminRole: "superAdmin" }];
                    if (superAdminRole) {
                        superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
                    }
                    const existingSuperAdmin = await User_1.default.findOne({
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
                    user.adminRole = superAdminRole ? superAdminRole._id.toString() : "superAdmin";
                }
                else {
                    const role = await Role_1.default.findById(adminRole);
                    if (!role) {
                        res.status(400).json({ success: false, message: "Specified admin role not found" });
                        return;
                    }
                    user.adminRole = adminRole;
                }
            }
        }
        if (directJobpost !== undefined && user.userType === "agency") {
            user.directJobpost = !!directJobpost;
        }
        await user.save();
        // Send notification if a jobseeker's status transitions to active
        if (user.status === "active" && oldStatus !== "active" && user.userType === "jobseeker") {
            try {
                await Notification_1.default.create({
                    recipient: user._id,
                    type: "update",
                    title: "Registration Approved",
                    description: "Your profile registration has been approved. You can now access and apply for all active jobs!",
                });
            }
            catch (err) {
                console.error("Error creating registration approved notification:", err);
            }
        }
        // Safely populate if not superAdmin
        if (user.adminRole && user.adminRole !== "superAdmin") {
            try {
                await user.populate("adminRole", "name permissions");
            }
            catch (err) {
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
                adminRole: populated.adminRole === "superAdmin" ? "Super Admin" : populated.adminRole?.name,
                status: populated.status,
                directJobpost: populated.directJobpost,
            },
        });
    }
    catch (error) {
        console.error("updateUser error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.updateUser = updateUser;
// PATCH /api/admin/users/:id/status  — quick status toggle
const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const validStatuses = ["active", "pending", "suspended"];
        const s = status?.toLowerCase();
        if (!validStatuses.includes(s)) {
            res
                .status(400)
                .json({
                success: false,
                message: "Status must be active, pending, or suspended",
            });
            return;
        }
        const oldUser = await User_1.default.findById(id);
        const oldStatus = oldUser ? oldUser.status : null;
        if (s === "active" && oldUser && (oldUser.userType === "jobseeker" || oldUser.userType === "student")) {
            const profile = await JobseekerProfile_1.default.findOne({ user: id });
            if (!profile || !profile.registrationCompleted) {
                res.status(400).json({
                    success: false,
                    message: `Cannot approve ${oldUser.userType}. The registration process must be completed first.`,
                });
                return;
            }
            const registrationPayments = await Payment_1.default.find({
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
        const user = await User_1.default.findByIdAndUpdate(id, { status: s }, { new: true }).select("-password");
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        // Send notification if a jobseeker's status transitions to active
        if (user.status === "active" && oldStatus !== "active" && user.userType === "jobseeker") {
            try {
                await Notification_1.default.create({
                    recipient: user._id,
                    type: "update",
                    title: "Registration Approved",
                    description: "Your profile registration has been approved. You can now access and apply for all active jobs!",
                });
            }
            catch (err) {
                console.error("Error creating registration approved notification in status update:", err);
            }
        }
        res
            .status(200)
            .json({ success: true, message: `User status set to ${s}`, user });
    }
    catch (error) {
        console.error("updateUserStatus error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.updateUserStatus = updateUserStatus;
// DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User_1.default.findById(id);
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        // Remove associated profile
        if (user.userType === "student" || user.userType === "jobseeker")
            await JobseekerProfile_1.default.deleteOne({ user: id });
        if (user.userType === "agency")
            await AgencyProfile_1.default.deleteOne({ user: id });
        await user.deleteOne();
        res
            .status(200)
            .json({ success: true, message: "User deleted successfully" });
    }
    catch (error) {
        console.error("deleteUser error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.deleteUser = deleteUser;
// GET /api/admin/users/:id — view detailed user account and profile
const getUserDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User_1.default.findById(id).select("-password");
        if (!user) {
            res.status(404).json({ success: false, message: "User not found" });
            return;
        }
        let profile = null;
        if (user.userType === "student") {
            // Students share the JobseekerProfile schema; also include enrollment info
            const sp = await JobseekerProfile_1.default.findOne({ user: id }).lean();
            const enrollments = await Enrollment_1.default.find({ studentId: id }).populate("courseId", "title type").lean();
            profile = {
                ...sp,
                enrollments: enrollments.map((e) => ({
                    _id: e._id.toString(),
                    progress: e.progress,
                    status: e.status,
                    courseId: e.courseId?._id?.toString() ?? "",
                    courseTitle: e.courseId?.title ?? "Unknown Course",
                    courseType: e.courseId?.type ?? "Course"
                }))
            };
        }
        else if (user.userType === "agency") {
            profile = await AgencyProfile_1.default.findOne({ user: id });
        }
        else if (user.userType === "jobseeker") {
            profile = await JobseekerProfile_1.default.findOne({ user: id });
        }
        let adminRoleName;
        if (user.userType === "admin" && user.adminRole) {
            if (user.adminRole.toString() === "superAdmin") {
                adminRoleName = "Super Admin";
            }
            else {
                const role = await Role_1.default.findById(user.adminRole);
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
    }
    catch (error) {
        console.error("getUserDetails error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getUserDetails = getUserDetails;
//# sourceMappingURL=userController.js.map