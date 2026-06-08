"use strict";
/**
 * One-time seed script — creates default roles and assigns Super Admin to existing admin accounts.
 *
 * Run with:
 *   npx ts-node src/utils/seedRoles.ts
 *
 * Safe to run multiple times (upserts roles, skips users already assigned).
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const mongoose_1 = __importDefault(require("mongoose"));
const Role_1 = __importDefault(require("../models/Role"));
const User_1 = __importDefault(require("../models/User"));
const ALL_PERMISSIONS = [
    "User Management",
    "Job Management",
    "Course Management",
    "Skill Assessment",
    "Reports & Analytics",
    "Payment Management",
    "System Settings",
];
const DEFAULT_ROLES = [
    {
        name: "Super Admin",
        description: "Full system access with all permissions",
        permissions: ALL_PERMISSIONS,
    },
    {
        name: "Course Manager",
        description: "Manage courses, content, and enrollments",
        permissions: ["Course Management", "Skill Assessment"],
    },
    {
        name: "Job Manager",
        description: "Manage job postings and applications",
        permissions: ["Job Management"],
    },
    {
        name: "Support Staff",
        description: "Handle user queries and basic operations",
        permissions: ["User Management"],
    },
];
async function seed() {
    await mongoose_1.default.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");
    // Upsert all default roles
    const roleMap = {};
    for (const def of DEFAULT_ROLES) {
        const role = await Role_1.default.findOneAndUpdate({ name: def.name }, { $set: { description: def.description, permissions: def.permissions } }, { upsert: true, new: true });
        roleMap[def.name] = role._id;
        console.log(`✔ Role "${def.name}" ready (${role._id})`);
    }
    // Assign Super Admin role to every admin user that has no role yet
    const superAdminRoleId = roleMap["Super Admin"];
    // Migrate legacy "superAdmin" string to actual Super Admin ObjectId to prevent populate cast errors
    const migrateResult = await User_1.default.updateMany({ userType: "admin", adminRole: "superAdmin" }, { $set: { adminRole: superAdminRoleId } });
    if (migrateResult.modifiedCount > 0) {
        console.log(`✔ Migrated ${migrateResult.modifiedCount} admin user(s) from legacy "superAdmin" string to real Role ObjectId`);
    }
    const result = await User_1.default.updateMany({ userType: "admin", $or: [{ adminRole: null }, { adminRole: { $exists: false } }] }, { $set: { adminRole: superAdminRoleId } });
    if (result.modifiedCount > 0) {
        console.log(`✔ Assigned Super Admin role to ${result.modifiedCount} admin user(s)`);
    }
    else {
        console.log("ℹ  No unassigned admin users found (already seeded or none exist)");
    }
    // Print a summary of all admin users
    const admins = await User_1.default.find({ userType: "admin" })
        .populate("adminRole", "name")
        .select("name email adminRole");
    console.log("\nAdmin users:");
    for (const admin of admins) {
        const roleName = admin.adminRole?.name ?? "— no role";
        console.log(`  ${admin.email}  →  ${roleName}`);
    }
    await mongoose_1.default.disconnect();
    console.log("\nDone.");
}
seed().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=seedRoles.js.map