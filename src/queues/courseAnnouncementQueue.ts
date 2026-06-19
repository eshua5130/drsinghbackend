import { Queue } from "bullmq";
import Redis from "ioredis";

export interface CourseAnnouncementJobData {
  courseId: string;
  title: string;
  duration: string;
  category: string;
  type: string;
  discount?: number;          // percentage (0-100); 0 or absent means no early-bird offer
  discountValidTill?: string; // ISO date string, required when discount > 0
  startDate?: string;         // workshops only
  endDate?: string;           // workshops only
}

function redisConnection() {
  const uri = process.env.REDIS_URI || "redis://127.0.0.1:6379";
  return new Redis(uri, { maxRetriesPerRequest: null });
}

export const courseAnnouncementQueue = new Queue<CourseAnnouncementJobData>(
  "course-announcement",
  { connection: redisConnection() as any }
);

export async function enqueueCourseAnnouncement(data: CourseAnnouncementJobData): Promise<void> {
  await courseAnnouncementQueue.add("send-emails" as any, data, {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  });
}
