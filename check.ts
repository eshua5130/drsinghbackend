import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/User";
import InternshipApplication from "./src/models/InternshipApplication";
import Payment from "./src/models/Payment";

dotenv.config();

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI as string);
    const user = await User.findOne({ email: "alokjena9556@gmail.com" });
    if (!user) {
      console.log("User not found");
      return;
    }
    const apps = await InternshipApplication.find({ studentId: user._id });
    console.log("Applications:", JSON.stringify(apps, null, 2));
    const payments = await Payment.find({ user: user._id, type: "internship" });
    console.log("Payments:", JSON.stringify(payments, null, 2));
  } catch (error) {
    console.error(error);
  } finally {
    process.exit(0);
  }
};
run();
