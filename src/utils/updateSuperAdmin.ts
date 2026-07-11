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

  const oldEmail = "director@sdtacademy.com";
  const newEmail = "director@techjobconsultants.com";

  // Check if new email user exists
  const existingNewUser = await User.findOne({ email: newEmail });
  const superAdminRole = await Role.findOne({ name: "Super Admin" });

  if (!superAdminRole) {
    console.error("Super Admin role not found in database!");
    await mongoose.disconnect();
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
    const oldUser = await User.findOne({ email: oldEmail });
    if (oldUser) {
      console.log(`Demoting old Super Admin ${oldEmail} to standard user...`);
      oldUser.userType = "jobseeker"; // or simply remove adminRole
      oldUser.adminRole = undefined;
      await oldUser.save();
      console.log(`✔ Demoted ${oldEmail}.`);
    }
  } else {
    // Just update the email of the old super admin
    const oldUser = await User.findOne({ email: oldEmail });
    if (oldUser) {
      console.log(`Updating Super Admin user email from ${oldEmail} to ${newEmail}...`);
      oldUser.email = newEmail;
      await oldUser.save();
      console.log(`✔ Successfully updated Super Admin email to ${newEmail}.`);
    } else {
      console.log(`No user found with email ${oldEmail}. Creating new Super Admin with email ${newEmail}...`);
      const newAdmin = await User.create({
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

  await mongoose.disconnect();
  console.log("Done!");
}

run().catch(console.error);
