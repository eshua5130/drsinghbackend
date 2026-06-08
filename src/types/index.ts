import { Request } from "express";

export type UserRole = "admin" | "agency" | "student" | "jobseeker";
export type UserStatus = "active" | "pending" | "suspended";

// Maps frontend label → backend role
export const FRONTEND_ROLE_MAP: Record<string, UserRole> = {
  "Job Seeker": "jobseeker",
  "Company":    "agency",
  "Employer":   "agency",
  "Student":    "student",
  "Admin":      "admin",
};

export interface JwtPayload {
  id: string;
  role: UserRole;
  email: string;
  adminRoleId?: string;
  orgId?: string;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}
