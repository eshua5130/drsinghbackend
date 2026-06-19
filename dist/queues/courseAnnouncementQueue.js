"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.courseAnnouncementQueue = void 0;
exports.enqueueCourseAnnouncement = enqueueCourseAnnouncement;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
function redisConnection() {
    const uri = process.env.REDIS_URI || "redis://127.0.0.1:6379";
    return new ioredis_1.default(uri, { maxRetriesPerRequest: null });
}
exports.courseAnnouncementQueue = new bullmq_1.Queue("course-announcement", { connection: redisConnection() });
async function enqueueCourseAnnouncement(data) {
    await exports.courseAnnouncementQueue.add("send-emails", data, {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 50 },
    });
}
//# sourceMappingURL=courseAnnouncementQueue.js.map