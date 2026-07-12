"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestRefund = exports.getMyPayments = void 0;
const Payment_1 = __importDefault(require("../models/Payment"));
const getMyPayments = async (req, res) => {
    try {
        const userId = req.user?.id;
        const payments = await Payment_1.default.find({ user: userId })
            .populate("courseId", "title type price")
            .populate("internshipId", "title fee")
            .sort("-createdAt")
            .lean();
        const formattedPayments = payments.map((p) => {
            let item = "Registration Fee";
            let typeOutput = p.type === "course"
                ? "Course"
                : p.type === "internship"
                    ? "Internship"
                    : "Assessment";
            let coursePrice = 1000;
            if (p.type === "course" && p.courseId) {
                item = p.courseId.title;
                coursePrice = p.courseId.price ?? 0;
                if (p.courseId.type === "Workshop")
                    typeOutput = "Workshop";
            }
            else if (p.type === "internship" && p.internshipId) {
                item = p.internshipId.title;
                coursePrice = p.internshipId.fee ?? 0;
            }
            return {
                id: p._id.toString(),
                transactionId: p.utrNumber,
                receiptUrl: p.receiptUrl || "",
                type: typeOutput,
                item,
                amount: p.amount,
                coursePrice,
                paymentMethod: "UPI / Bank Transfer",
                date: p.createdAt,
                status: p.status, // "pending", "verified", "failed", "refunded"
                refundStatus: p.refundStatus || "none", // "none", "requested", "rejected"
                refundRequestReason: p.refundRequestReason || "",
                refundRejectReason: p.refundRejectReason || "",
            };
        });
        res.json({ success: true, payments: formattedPayments });
    }
    catch (error) {
        res
            .status(500)
            .json({ success: false, message: error.message || "Server Error" });
    }
};
exports.getMyPayments = getMyPayments;
const requestRefund = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { reason, accountDetails } = req.body;
        if (!reason || !accountDetails) {
            res
                .status(400)
                .json({
                success: false,
                message: "Reason and Account Details are required",
            });
            return;
        }
        const payment = await Payment_1.default.findOne({ _id: id, user: userId });
        if (!payment) {
            res.status(404).json({ success: false, message: "Payment not found" });
            return;
        }
        if (payment.status !== "verified") {
            res
                .status(400)
                .json({
                success: false,
                message: "Only completed payments can be refunded",
            });
            return;
        }
        if (payment.type === "registration") {
            res
                .status(400)
                .json({
                success: false,
                message: "Registration and Assessment fees are non-refundable",
            });
            return;
        }
        if (payment.refundStatus === "requested" ||
            payment.refundStatus === "rejected") {
            res
                .status(400)
                .json({
                success: false,
                message: "Refund already processed or requested",
            });
            return;
        }
        // Check 7-day window
        const paymentDate = new Date(payment.createdAt);
        const currentDate = new Date();
        const diffTime = Math.abs(currentDate.getTime() - paymentDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 7) {
            res
                .status(400)
                .json({
                success: false,
                message: "Refund requests are only allowed within 7 days of payment",
            });
            return;
        }
        payment.refundStatus = "requested";
        payment.refundRequestReason = reason;
        payment.refundAccountDetails = accountDetails;
        await payment.save();
        // Send refund request notifications
        try {
            const User = require("../models/User").default;
            const user = await User.findById(userId);
            if (user) {
                let itemName = "Registration Fee";
                if (payment.type === "course" && payment.courseId) {
                    const Course = require("../models/Course").default;
                    const course = await Course.findById(payment.courseId).lean();
                    if (course)
                        itemName = course.title;
                }
                else if (payment.type === "internship" && payment.internshipId) {
                    const Internship = require("../models/Internship").default;
                    const internship = await Internship.findById(payment.internshipId).lean();
                    if (internship)
                        itemName = internship.title;
                }
                const { sendRefundRequestSMS, sendRefundRequestEmail, } = require("../services/msg91");
                const notificationVars = {
                    name: user.name || "User",
                    amount: payment.amount,
                    item: itemName,
                };
                if (user.phone) {
                    await sendRefundRequestSMS(user.phone, notificationVars);
                }
                if (user.email) {
                    await sendRefundRequestEmail(user.email, notificationVars);
                }
            }
        }
        catch (err) {
            console.warn(`[Refund Request Notification Error] Failed to send notifications: ${err.message}`);
        }
        res.json({
            success: true,
            message: "Refund requested successfully",
            payment,
        });
    }
    catch (error) {
        res
            .status(500)
            .json({ success: false, message: error.message || "Server Error" });
    }
};
exports.requestRefund = requestRefund;
//# sourceMappingURL=paymentController.js.map