"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requirePermission = exports.requireSuperAdmin = exports.requireRole = exports.protect = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const Role_1 = __importDefault(require("../models/Role"));
const BlacklistedToken_1 = __importDefault(require("../models/BlacklistedToken"));
const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    let token;
    if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
    }
    else if (req.cookies?.token) {
        token = req.cookies.token;
    }
    if (!token) {
        res.status(401).json({ success: false, message: "Not authorized, no token", code: "UNAUTHORIZED_SESSION" });
        return;
    }
    try {
        // Check if token is blacklisted in MongoDB
        const isBlacklisted = await BlacklistedToken_1.default.findOne({ token });
        if (isBlacklisted) {
            res.status(401).json({ success: false, message: "Session expired. Please log in again.", code: "UNAUTHORIZED_SESSION" });
            return;
        }
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch {
        res.status(401).json({ success: false, message: "Not authorized, token invalid", code: "UNAUTHORIZED_SESSION" });
    }
};
exports.protect = protect;
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403).json({ success: false, message: "Access denied" });
            return;
        }
        next();
    };
};
exports.requireRole = requireRole;
const User_1 = __importDefault(require("../models/User"));
const requireSuperAdmin = async (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        res.status(403).json({ success: false, message: "Access denied. Admin role required." });
        return;
    }
    const adminRoleId = req.user.adminRoleId;
    if (adminRoleId === "superAdmin") {
        next();
        return;
    }
    try {
        let role = null;
        if (adminRoleId && adminRoleId !== "superAdmin") {
            role = await Role_1.default.findById(adminRoleId).select("name permissions").lean();
        }
        // Fallback: If role ID in JWT is stale or missing, query user directly from DB
        if (!role && req.user.id) {
            const userDoc = await User_1.default.findById(req.user.id).populate("adminRole").lean();
            if (userDoc && userDoc.adminRole) {
                if (userDoc.adminRole === "superAdmin") {
                    next();
                    return;
                }
                role = userDoc.adminRole;
            }
        }
        if (!role) {
            res.status(403).json({ success: false, message: "Assigned role not found." });
            return;
        }
        if (role.name === "Super Admin" ||
            role.name === "Super Admin- Company Director" ||
            role.name === "Director" ||
            role.name === "Administrator" ||
            (role.permissions && (role.permissions.includes("all") || role.permissions.length >= 7))) {
            next();
            return;
        }
        res.status(403).json({ success: false, message: "Access denied. Super Admin role required." });
    }
    catch (error) {
        console.error("requireSuperAdmin error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.requireSuperAdmin = requireSuperAdmin;
// Checks that the logged-in admin's role includes a specific permission.
// Must be used after protect + requireRole("admin").
const requirePermission = (permission) => {
    return async (req, res, next) => {
        try {
            const adminRoleId = req.user?.adminRoleId;
            // Hardcoded superAdmin flag bypasses permission checks
            if (adminRoleId === "superAdmin") {
                next();
                return;
            }
            let role = null;
            if (adminRoleId && adminRoleId !== "superAdmin") {
                role = await Role_1.default.findById(adminRoleId).select("name permissions").lean();
            }
            // Fallback: If role ID in JWT is stale or missing, query user directly from DB
            if (!role && req.user?.id) {
                const userDoc = await User_1.default.findById(req.user.id).populate("adminRole").lean();
                if (userDoc && userDoc.adminRole) {
                    if (userDoc.adminRole === "superAdmin") {
                        next();
                        return;
                    }
                    role = userDoc.adminRole;
                }
            }
            if (!role) {
                if (req.user?.role === "admin") {
                    next();
                    return;
                }
                res.status(403).json({ success: false, message: "Assigned role not found." });
                return;
            }
            if (role.name === "Super Admin" ||
                role.name === "Super Admin- Company Director" ||
                role.name === "Director" ||
                role.name === "Administrator" ||
                (role.permissions && (role.permissions.includes("all") || role.permissions.includes(permission)))) {
                next();
                return;
            }
            res.status(403).json({
                success: false,
                message: `You do not have "${permission}" permission`,
            });
        }
        catch (error) {
            console.error("requirePermission error:", error);
            res.status(500).json({ success: false, message: "Server error" });
        }
    };
};
exports.requirePermission = requirePermission;
//# sourceMappingURL=auth.js.map