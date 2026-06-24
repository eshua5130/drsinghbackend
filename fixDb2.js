require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require("mongoose");
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const Payment = mongoose.connection.collection("payments");
  const r = await Payment.updateMany({status: "refunded", refundStatus: "requested"}, { $set: { refundStatus: "none" } });
  console.log("Fixed:", r.modifiedCount);
  process.exit(0);
}).catch(console.error);
