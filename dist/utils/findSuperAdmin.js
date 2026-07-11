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
    const superAdminRole = await Role_1.default.findOne({ name: "Super Admin" });
    console.log("Super Admin Role:", superAdminRole);
    const superAdminQuery = [{ adminRole: "superAdmin" }];
    if (superAdminRole) {
        superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
    }
    const superAdmins = await User_1.default.find({
        userType: "admin",
        $or: superAdminQuery,
    }).lean();
    console.log("\nSuper Admins:");
    superAdmins.forEach(u => {
        console.log(`- ID: ${u._id}, Name: ${u.name}, Email: ${u.email}, adminRole: ${u.adminRole}`);
    });
    await mongoose_1.default.disconnect();
}
run().catch(console.error);
//# sourceMappingURL=findSuperAdmin.js.map