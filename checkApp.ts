import mongoose from "mongoose";
import path from "path";
import dotenv from "dotenv";
import InternshipApplication from "./src/models/InternshipApplication";

dotenv.config({ path: path.join(__dirname, ".env") });

async function check() {
  await mongoose.connect(process.env.MONGO_URI as string);
  const apps = await InternshipApplication.find({ finalFee: { $ne: null } }).lean();
  console.log(JSON.stringify(apps.map((a: any) => ({ id: a._id, student: a.studentId, internship: a.internshipId, finalFee: a.finalFee, originalFee: a.originalFee })), null, 2));
  mongoose.disconnect();
}
check();
