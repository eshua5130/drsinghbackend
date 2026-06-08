import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Role from "../models/Role";
import { AuthRequest, JwtPayload, UserRole } from "../types";

export const protect = (req: AuthRequest, res: Response, next: NextFunction): void => {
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

export const requireSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== "admin" || req.user.adminRoleId !== "superAdmin") {
    res.status(403).json({ success: false, message: "Access denied. Super Admin role required." });
    return;
  }
  next();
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

      // No role assigned — deny access
      if (!adminRoleId) {
        res.status(403).json({
          success: false,
          message: "No admin role assigned. Contact a Super Admin.",
        });
        return;
      }

      const role = await Role.findById(adminRoleId).select("permissions").lean();
      if (!role) {
        res.status(403).json({ success: false, message: "Assigned role not found" });
        return;
      }

      if (!role.permissions.includes(permission)) {
        res.status(403).json({
          success: false,
          message: `You do not have "${permission}" permission`,
        });
        return;
      }

      next();
    } catch (error) {
      console.error("requirePermission error:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  };
};
