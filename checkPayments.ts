import mongoose from "mongoose";
import path from "path";
import dotenv from "dotenv";
import Payment from "./src/models/Payment";

dotenv.config({ path: path.join(__dirname, ".env") });

async function check() {
  await mongoose.connect(process.env.MONGO_URI as string);
  const payments = await Payment.find({ type: "internship" }).lean();
  console.log(JSON.stringify(payments, null, 2));
  mongoose.disconnect();
}
check();
