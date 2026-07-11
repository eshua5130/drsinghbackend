"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const mongoose_1 = __importDefault(require("mongoose"));
const User_1 = __importDefault(require("../models/User"));
const Role_1 = __importDefault(require("../models/Role"));
async function run() {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI not found");
        process.exit(1);
    }
    await mongoose_1.default.connect(process.env.MONGO_URI);
    console.log("Connected to database");
    const oldEmail = "director@sdtacademy.com";
    const newEmail = "director@techjobconsultants.com";
    // Check if new email user exists
    const existingNewUser = await User_1.default.findOne({ email: newEmail });
    const superAdminRole = await Role_1.default.findOne({ name: "Super Admin" });
    if (!superAdminRole) {
        console.error("Super Admin role not found in database!");
        await mongoose_1.default.disconnect();
        process.exit(1);
    }
    const superAdminRoleId = superAdminRole._id.toString();
    if (existingNewUser) {
        console.log(`User with new email ${newEmail} already exists. Promoting them to Super Admin...`);
        existingNewUser.userType = "admin";
        existingNewUser.adminRole = superAdminRoleId;
        await existingNewUser.save();
        console.log(`✔ Promoted ${newEmail} to Super Admin.`);
        // Downgrade or remove old super admin
        const oldUser = await User_1.default.findOne({ email: oldEmail });
        if (oldUser) {
            console.log(`Demoting old Super Admin ${oldEmail} to standard user...`);
            oldUser.userType = "jobseeker"; // or simply remove adminRole
            oldUser.adminRole = undefined;
            await oldUser.save();
            console.log(`✔ Demoted ${oldEmail}.`);
        }
    }
    else {
        // Just update the email of the old super admin
        const oldUser = await User_1.default.findOne({ email: oldEmail });
        if (oldUser) {
            console.log(`Updating Super Admin user email from ${oldEmail} to ${newEmail}...`);
            oldUser.email = newEmail;
            await oldUser.save();
            console.log(`✔ Successfully updated Super Admin email to ${newEmail}.`);
        }
        else {
            console.log(`No user found with email ${oldEmail}. Creating new Super Admin with email ${newEmail}...`);
            const newAdmin = await User_1.default.create({
                name: "Dr Sarman Singh",
                email: newEmail,
                password: "TempPassword123!", // User should reset this
                userType: "admin",
                adminRole: superAdminRoleId,
                status: "active",
                isEmailVerified: true,
            });
            console.log(`✔ Created new Super Admin user ${newEmail}.`);
        }
    }
    await mongoose_1.default.disconnect();
    console.log("Done!");
}
run().catch(console.error);
//# sourceMappingURL=updateSuperAdmin.js.map