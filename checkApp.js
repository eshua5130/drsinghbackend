const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const InternshipApplication = require("./src/models/InternshipApplication").default;

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const apps = await InternshipApplication.find({ finalFee: { $ne: null } }).lean();
  console.log(JSON.stringify(apps.map(a => ({ id: a._id, student: a.studentId, internship: a.internshipId, finalFee: a.finalFee, originalFee: a.originalFee })), null, 2));
  mongoose.disconnect();
}
check();
