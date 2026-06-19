"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startCourseAnnouncementWorker = startCourseAnnouncementWorker;
const bullmq_1 = require("bullmq");
const User_1 = __importDefault(require("../models/User"));
const msg91_1 = require("../services/msg91");
const DB_PAGE_SIZE = 500;
const EMAIL_CHUNK_SIZE = 100;
function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}
function resolveTemplateAndVars(data) {
    const { title, duration, category, type, discount, discountValidTill, startDate, endDate } = data;
    const hasOffer = !!(discount && discount > 0 && discountValidTill);
    const isWorkshop = type === "Workshop";
    const contactVars = {
        website_url: process.env.WEBSITE_URL || "https://sdtacademy.com",
        website_display: process.env.WEBSITE_DISPLAY || "www.sdtacademy.com",
        email_address: process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com",
        phone_number: process.env.SDT_PHONE || "",
        director_name: process.env.SDT_DIRECTOR_NAME || "",
        director_designation: process.env.SDT_DIRECTOR_DESIGNATION || "",
    };
    const offerVars = hasOffer
        ? {
            discount_percent: String(discount),
            discount_valid_till: formatDate(discountValidTill),
        }
        : {};
    if (isWorkshop) {
        return {
            templateId: hasOffer
                ? process.env.MSG91_EMAIL_WORKSHOP_OFFER_TEMPLATE_ID
                : process.env.MSG91_EMAIL_WORKSHOP_TEMPLATE_ID,
            vars: {
                workshop_name: title,
                subject_area: category,
                start_date: startDate ? formatDate(startDate) : "",
                end_date: endDate ? formatDate(endDate) : "",
                ...contactVars,
                ...offerVars,
            },
        };
    }
    return {
        templateId: hasOffer
            ? process.env.MSG91_EMAIL_COURSE_OFFER_TEMPLATE_ID
            : process.env.MSG91_EMAIL_COURSE_TEMPLATE_ID,
        vars: {
            course_name: title,
            duration,
            subject_area: category,
            ...contactVars,
            ...offerVars,
        },
    };
}
async function processCourseAnnouncementJob(job) {
    const { templateId, vars } = resolveTemplateAndVars(job.data);
    let lastId = undefined;
    let totalSent = 0;
    while (true) {
        const filter = {
            status: "active",
            email: { $exists: true, $ne: "" },
        };
        if (lastId)
            filter._id = { $gt: lastId };
        const users = await User_1.default.find(filter)
            .select("_id email")
            .sort({ _id: 1 })
            .limit(DB_PAGE_SIZE)
            .lean();
        if (users.length === 0)
            break;
        for (let i = 0; i < users.length; i += EMAIL_CHUNK_SIZE) {
            const emails = users
                .slice(i, i + EMAIL_CHUNK_SIZE)
                .map((u) => u.email)
                .filter(Boolean);
            if (emails.length > 0) {
                await (0, msg91_1.sendCourseAnnouncementBatch)(emails, vars, templateId);
                totalSent += emails.length;
            }
            await new Promise((r) => setTimeout(r, 150));
        }
        lastId = users[users.length - 1]._id;
        await job.updateProgress(totalSent);
        if (users.length < DB_PAGE_SIZE)
            break;
    }
    return { totalSent };
}
function startCourseAnnouncementWorker() {
    const uri = process.env.REDIS_URI || "redis://127.0.0.1:6379";
    const IORedis = require("ioredis");
    const connection = new IORedis(uri, { maxRetriesPerRequest: null });
    const worker = new bullmq_1.Worker("course-announcement", processCourseAnnouncementJob, { connection: connection, concurrency: 1 });
    worker.on("completed", (job, result) => {
        console.log(`[Announcement] Job ${job.id} done — sent to ${result.totalSent} users for "${job.data.title}" (${job.data.type})`);
    });
    worker.on("failed", (job, err) => {
        console.error(`[Announcement] Job ${job?.id} failed for "${job?.data?.title}": ${err.message}`);
    });
    console.log("[Announcement] Worker started");
    return worker;
}
//# sourceMappingURL=courseAnnouncementWorker.js.map