import { Request } from "express";
export type UserRole = "admin" | "agency" | "student" | "jobseeker";
export type UserStatus = "active" | "pending" | "suspended";
export declare const FRONTEND_ROLE_MAP: Record<string, UserRole>;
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
//# sourceMappingURL=index.d.ts.map