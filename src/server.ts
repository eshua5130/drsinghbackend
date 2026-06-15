import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import connectDB from "./config/db";
import { startCourseAnnouncementWorker } from "./workers/courseAnnouncementWorker";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startCourseAnnouncementWorker();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
});
