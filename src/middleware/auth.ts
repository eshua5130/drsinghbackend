import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Role from "../models/Role";
import { AuthRequest, JwtPayload, UserRole } from "../types";
import BlacklistedToken from "../models/BlacklistedToken";

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401).json({ success: false, message: "Not authorized, no token", code: "UNAUTHORIZED_SESSION" });
    return;
  }

  try {
    // Check if token is blacklisted in MongoDB
    const isBlacklisted = await BlacklistedToken.findOne({ token });
    if (isBlacklisted) {
      res.status(401).json({ success: false, message: "Session expired. Please log in again.", code: "UNAUTHORIZED_SESSION" });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Not authorized, token invalid", code: "UNAUTHORIZED_SESSION" });
  }
};

export const requireRole = (...roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: "Access denied" });
      return;
    }
    next();
  };
};

import User from "../models/User";

export const requireSuperAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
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
    let role: any = null;
    if (adminRoleId && adminRoleId !== "superAdmin") {
      role = await Role.findById(adminRoleId).select("name permissions").lean();
    }

    // Fallback: If role ID in JWT is stale or missing, query user directly from DB
    if (!role && req.user.id) {
      const userDoc = await User.findById(req.user.id).populate("adminRole").lean();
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

    if (
      role.name === "Super Admin" ||
      role.name === "Super Admin- Company Director" ||
      role.name === "Director" ||
      role.name === "Administrator" ||
      (role.permissions && (role.permissions.includes("all") || role.permissions.length >= 7))
    ) {
      next();
      return;
    }

    res.status(403).json({ success: false, message: "Access denied. Super Admin role required." });
  } catch (error) {
    console.error("requireSuperAdmin error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Checks that the logged-in admin's role includes a specific permission.
// Must be used after protect + requireRole("admin").
export const requirePermission = (permission: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const adminRoleId = req.user?.adminRoleId;

      // Hardcoded superAdmin flag bypasses permission checks
      if (adminRoleId === "superAdmin") {
        next();
        return;
      }

      let role: any = null;
      if (adminRoleId && adminRoleId !== "superAdmin") {
        role = await Role.findById(adminRoleId).select("name permissions").lean();
      }

      // Fallback: If role ID in JWT is stale or missing, query user directly from DB
      if (!role && req.user?.id) {
        const userDoc = await User.findById(req.user.id).populate("adminRole").lean();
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

      if (
        role.name === "Super Admin" ||
        role.name === "Super Admin- Company Director" ||
        role.name === "Director" ||
        role.name === "Administrator" ||
        (role.permissions && (role.permissions.includes("all") || role.permissions.includes(permission)))
      ) {
        next();
        return;
      }

      res.status(403).json({
        success: false,
        message: `You do not have "${permission}" permission`,
      });
    } catch (error) {
      console.error("requirePermission error:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  };
};
