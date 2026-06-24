require("dotenv").config();
const mongoose = require("mongoose");
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const db = mongoose.connection.useDb("test"); // Or whatever db it uses
  const Payment = mongoose.connection.collection("payments");
  const r = await Payment.updateMany({status: "refunded", refundStatus: "requested"}, {$set: {refundStatus: "none"}});
  console.log("Fixed:", r.modifiedCount);
  process.exit(0);
});
