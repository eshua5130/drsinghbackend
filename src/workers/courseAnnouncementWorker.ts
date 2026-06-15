import { Worker, Job } from "bullmq";
import User from "../models/User";
import { sendCourseAnnouncementBatch } from "../services/msg91";
import type { CourseAnnouncementJobData } from "../queues/courseAnnouncementQueue";

// Fetch 500 users per DB round-trip; send 100 per MSG91 API call.
// Cursor-based pagination (_id > lastId) keeps queries fast even at lakhs of records.
const DB_PAGE_SIZE = 500;
const EMAIL_CHUNK_SIZE = 100;

async function processCourseAnnouncementJob(job: Job<CourseAnnouncementJobData>): Promise<{ totalSent: number }> {
  const { title, duration, category, discount, discountValidTill } = job.data;

  const hasOffer = discount && discount > 0 && discountValidTill;

  // Pick template: with early bird offer, or plain announcement
  const templateId = hasOffer
    ? process.env.MSG91_EMAIL_COURSE_OFFER_TEMPLATE_ID!
    : process.env.MSG91_EMAIL_COURSE_TEMPLATE_ID!;

  const commonVars = {
    course_name: title,
    duration,
    subject_area: category,
    website_url: process.env.WEBSITE_URL || "https://sdtacademy.com",
    website_display: process.env.WEBSITE_DISPLAY || "www.sdtacademy.com",
    email_address: process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com",
    phone_number: process.env.SDT_PHONE || "",
    director_name: process.env.SDT_DIRECTOR_NAME || "",
    director_designation: process.env.SDT_DIRECTOR_DESIGNATION || "",
  };

  const templateVars: Record<string, string> = hasOffer
    ? {
        ...commonVars,
        discount_percent: String(discount),
        discount_valid_till: new Date(discountValidTill!).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      }
    : commonVars;

  let lastId: any = undefined;
  let totalSent = 0;

  while (true) {
    // Cursor-based pagination — never uses skip(), stays O(log n) at any scale
    const filter: Record<string, any> = {
      status: "active",
      email: { $exists: true, $ne: "" },
    };
    if (lastId) filter._id = { $gt: lastId };

    const users = await User.find(filter)
      .select("_id email")
      .sort({ _id: 1 })
      .limit(DB_PAGE_SIZE)
      .lean();

    if (users.length === 0) break;

    for (let i = 0; i < users.length; i += EMAIL_CHUNK_SIZE) {
      const emails = users
        .slice(i, i + EMAIL_CHUNK_SIZE)
        .map((u) => u.email)
        .filter(Boolean) as string[];

      if (emails.length > 0) {
        await sendCourseAnnouncementBatch(emails, templateVars, templateId);
        totalSent += emails.length;
      }

      // Brief pause between MSG91 API calls to respect rate limits
      await new Promise((r) => setTimeout(r, 150));
    }

    lastId = users[users.length - 1]._id;
    await job.updateProgress(totalSent);

    if (users.length < DB_PAGE_SIZE) break;
  }

  return { totalSent };
}

export function startCourseAnnouncementWorker(): Worker<CourseAnnouncementJobData> {
  const uri = process.env.REDIS_URI || "redis://127.0.0.1:6379";
  const url = new URL(uri);
  const connection = {
    host: url.hostname,
    port: parseInt(url.port || "6379", 10),
    password: url.password || undefined,
    maxRetriesPerRequest: null as null,
  };

  const worker = new Worker<CourseAnnouncementJobData>(
    "course-announcement",
    processCourseAnnouncementJob,
    {
      connection,
      concurrency: 1, // one announcement blast at a time — avoids hammering MSG91
    }
  );

  worker.on("completed", (job, result) => {
    console.log(
      `[CourseAnnouncement] Job ${job.id} done — sent to ${result.totalSent} users for "${job.data.title}"`
    );
  });

  worker.on("failed", (job, err) => {
    console.error(
      `[CourseAnnouncement] Job ${job?.id} failed for "${job?.data?.title}": ${err.message}`
    );
  });

  console.log("[CourseAnnouncement] Worker started");
  return worker;
}
