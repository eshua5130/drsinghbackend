/**
 * Migration script to set a user as Super Admin.
 * 
 * Usage:
 *   npx ts-node src/utils/makeSuperAdmin.ts <email>
 */

import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import User from "../models/User";

const email = process.argv[2] || "sdtech@gmail.com";

async function run() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI not found in environment");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const user = await User.findOne({ email });

  if (!user) {
    console.error(`User with email ${email} not found`);
    process.exit(1);
  }

  user.userType = "admin";
  user.adminRole = "superAdmin";
  // @ts-ignore - status might be restricted by enum in TS but we want to ensure it's active
  user.status = "active";

  await user.save();

  console.log(`\n✔ User ${email} is now a Super Admin.`);
  console.log(`  _id:       ${user._id}`);
  console.log(`  userType:  ${user.userType}`);
  console.log(`  adminRole: ${user.adminRole}\n`);

  await mongoose.disconnect();
  console.log("Disconnected from MongoDB");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
