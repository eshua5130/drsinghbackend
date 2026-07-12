"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.enqueueCourseAnnouncement = enqueueCourseAnnouncement;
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
async function processEmailsInBackground(data) {
    try {
        const { templateId, vars } = resolveTemplateAndVars(data);
        let lastId = undefined;
        let totalSent = 0;
        console.log(`[Announcement] Starting background email announcement for "${data.title}"`);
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
                    try {
                        await (0, msg91_1.sendCourseAnnouncementBatch)(emails, vars, templateId);
                        totalSent += emails.length;
                    }
                    catch (err) {
                        console.error(`[Announcement] Failed to send email batch: ${err.message}`);
                    }
                }
                // Slight delay to avoid hitting rate limits
                await new Promise((r) => setTimeout(r, 150));
            }
            lastId = users[users.length - 1]._id;
            if (users.length < DB_PAGE_SIZE)
                break;
        }
        console.log(`[Announcement] Finished background announcement for "${data.title}" - sent to ${totalSent} users`);
    }
    catch (err) {
        console.error(`[Announcement] Background processing failed: ${err.message}`);
    }
}
async function enqueueCourseAnnouncement(data) {
    // Execute in background immediately
    setImmediate(() => {
        processEmailsInBackground(data);
    });
}
//# sourceMappingURL=courseAnnouncementQueue.js.map