import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import User from "../models/User";
import Role from "../models/Role";

async function run() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI not found");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to database");

  const superAdminRole = await Role.findOne({ name: "Super Admin" });
  console.log("Super Admin Role:", superAdminRole);

  const superAdminQuery: any[] = [{ adminRole: "superAdmin" }];
  if (superAdminRole) {
    superAdminQuery.push({ adminRole: superAdminRole._id.toString() });
  }

  const superAdmins = await User.find({
    userType: "admin",
    $or: superAdminQuery,
  }).lean();

  console.log("\nSuper Admins:");
  superAdmins.forEach(u => {
    console.log(`- ID: ${u._id}, Name: ${u.name}, Email: ${u.email}, adminRole: ${u.adminRole}`);
  });

  await mongoose.disconnect();
}

run().catch(console.error);
