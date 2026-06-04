import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import AssignedTest from "../models/AssignedTest";
import SkillResult from "../models/SkillResult";

async function run() {
  await mongoose.connect(process.env.MONGO_URI || "");
  console.log("Connected to MongoDB");

  const id = "6a1fcb4c1d9bfa99699b07d5";
  if (!mongoose.Types.ObjectId.isValid(id)) {
    console.log(`Invalid ID: ${id}`);
    const first = await AssignedTest.findOne().populate("resultId");
    console.log("First assignment in DB:", JSON.stringify(first, null, 2));
    await mongoose.disconnect();
    return;
  }

  const assignment = await AssignedTest.findById(id).populate("resultId");
  console.log("Assignment:", JSON.stringify(assignment, null, 2));

  if (assignment?.resultId) {
    const result = await SkillResult.findById(assignment.resultId);
    console.log("Result:", JSON.stringify(result, null, 2));
  }

  await mongoose.disconnect();
}

run().catch(console.error);
