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

  const superAdminRole = await Role.findOne({ name: "Super Admin" }).select("_id").lean();
  console.log("Super Admin Role:", superAdminRole);

  const excludeRoles = ["superAdmin"];
  if (superAdminRole) {
    excludeRoles.push(superAdminRole._id.toString());
  }
  console.log("Excluding roles:", excludeRoles);

  const filteredAdmins = await User.find({
    userType: "admin",
    adminRole: { $nin: excludeRoles }
  }).lean();

  console.log("\nFiltered Admins (Non-Super Admins):");
  filteredAdmins.forEach(u => {
    console.log(`- ID: ${u._id}, Name: ${u.name}, Email: ${u.email}, adminRole: ${u.adminRole}`);
  });

  await mongoose.disconnect();
}

run().catch(console.error);
