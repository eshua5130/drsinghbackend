import mongoose from "mongoose";
import Payment from "./src/models/Payment";
import * as dotenv from "dotenv";

dotenv.config();

async function fix() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log("Connected to MongoDB");

  const result = await Payment.updateMany(
    { status: "refunded", refundStatus: "requested" },
    { $set: { refundStatus: "none" } }
  );

  console.log("Fixed payments:", result.modifiedCount);
  await mongoose.disconnect();
}

fix().catch(console.error);
