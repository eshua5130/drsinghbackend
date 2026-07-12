require("dotenv").config({ path: "d:/sdTechBakend/.env" });
const mongoose = require("mongoose");

async function fix() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI not found in env!");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB.");

  // Get collections
  const User = mongoose.connection.collection("users");
  const JobseekerProfile = mongoose.connection.collection("jobseekerprofiles");

  // Find all student users
  const students = await User.find({ userType: "student" }).toArray();
  const studentIds = students.map(s => s._id);

  console.log(`Found ${students.length} student users in database.`);

  if (studentIds.length > 0) {
    const result = await JobseekerProfile.updateMany(
      { user: { $in: studentIds } },
      { $set: { registrationCompleted: true } }
    );
    console.log(`Updated profiles: matched ${result.matchedCount}, modified ${result.modifiedCount}`);
  }

  mongoose.connection.close();
  process.exit(0);
}

fix().catch(err => {
  console.error(err);
  process.exit(1);
});
