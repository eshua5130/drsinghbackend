"use strict";
/**
 * Seed Super Admin Script
 *
 * Usage:
 *   npx ts-node src/utils/seedSuperAdmin.ts <email> <password> [name]
 * Or reads ADMIN_EMAIL and ADMIN_PASSWORD from .env.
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
async function run() {
    const emailArg = process.argv[2];
    const passwordArg = process.argv[3];
    const nameArg = process.argv[4] || "Super Admin";
    const email = (emailArg || process.env.ADMIN_EMAIL || "director@techjobconsultants.com").trim().toLowerCase();
    const password = passwordArg || process.env.ADMIN_PASSWORD || "Super@singh123";
    if (!email || !password) {
        console.error("❌ Error: Email and password must be provided.");
        console.error("Usage: npx ts-node src/utils/seedSuperAdmin.ts <email> <password> [name]");
        console.error("Alternatively, define ADMIN_EMAIL and ADMIN_PASSWORD in your .env file.");
        process.exit(1);
    }
    if (password.length < 6) {
        console.error("❌ Error: Password must be at least 6 characters long.");
        process.exit(1);
    }
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
        console.error("❌ Error: MONGO_URI not found in environment variables.");
        process.exit(1);
    }
    console.log(`Connecting to MongoDB...`);
    await mongoose_1.default.connect(mongoUri);
    console.log("Connected to MongoDB.");
    // 1. Ensure Super Admin role exists
    console.log("Ensuring 'Super Admin' role exists...");
    let superAdminRole = await Role_1.default.findOne({ name: "Super Admin" });
    if (!superAdminRole) {
        superAdminRole = await Role_1.default.create({
            name: "Super Admin",
            description: "Full system access with all permissions",
            permissions: ALL_PERMISSIONS,
        });
        console.log(`✔ Created 'Super Admin' role with ID: ${superAdminRole._id}`);
    }
    else {
        // Update permissions just in case
        superAdminRole.permissions = ALL_PERMISSIONS;
        await superAdminRole.save();
        console.log(`✔ 'Super Admin' role verified (ID: ${superAdminRole._id})`);
    }
    // 2. Find or create the admin user
    console.log(`Checking for existing user with email: ${email}...`);
    let user = await User_1.default.findOne({ email });
    if (user) {
        console.log(`User found. Updating user to Super Admin...`);
        user.name = nameArg || user.name;
        user.password = password; // pre-save hook will hash this automatically
        user.userType = "admin";
        user.adminRole = superAdminRole._id.toString();
        user.status = "active";
        user.isEmailVerified = true;
        await user.save();
        console.log(`✔ User '${email}' successfully updated to Super Admin.`);
    }
    else {
        // Check if another super admin already exists
        const superAdminQuery = [{ adminRole: "superAdmin" }];
        if (superAdminRole) {
            superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
        }
        const existingSuperAdmin = await User_1.default.findOne({
            userType: "admin",
            $or: superAdminQuery,
        });
        if (existingSuperAdmin) {
            console.error(`❌ Error: A Super Admin already exists in the system with email: ${existingSuperAdmin.email}. Only one is allowed.`);
            await mongoose_1.default.disconnect();
            process.exit(1);
        }
        console.log(`User not found. Creating new Super Admin user...`);
        user = await User_1.default.create({
            name: nameArg,
            email,
            password,
            userType: "admin",
            adminRole: superAdminRole._id.toString(),
            status: "active",
            isEmailVerified: true,
        });
        console.log(`✔ Super Admin user '${email}' successfully created.`);
    }
    await mongoose_1.default.disconnect();
    console.log("Disconnected from MongoDB. Done!");
}
run().catch((err) => {
    console.error("❌ Execution failed:", err);
    process.exit(1);
});
//# sourceMappingURL=seedSuperAdmin.js.map