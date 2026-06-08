"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markNotificationAsRead = exports.markAllNotificationsAsRead = exports.getNotifications = void 0;
const Notification_1 = __importDefault(require("../../models/Notification"));
// GET /api/jobseeker/notifications
const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification_1.default.find({ recipient: req.user.id })
            .sort({ createdAt: -1 });
        res.json({ success: true, notifications });
    }
    catch (err) {
        console.error("getNotifications error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getNotifications = getNotifications;
// POST /api/jobseeker/notifications/read-all
const markAllNotificationsAsRead = async (req, res) => {
    try {
        await Notification_1.default.updateMany({ recipient: req.user.id, isUnread: true }, { isUnread: false });
        res.json({ success: true, message: "All notifications marked as read" });
    }
    catch (err) {
        console.error("markAllNotificationsAsRead error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.markAllNotificationsAsRead = markAllNotificationsAsRead;
// PATCH /api/jobseeker/notifications/:id/read
const markNotificationAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const notification = await Notification_1.default.findOneAndUpdate({ _id: id, recipient: req.user.id }, { isUnread: false }, { new: true });
        if (!notification) {
            res.status(404).json({ success: false, message: "Notification not found" });
            return;
        }
        res.json({ success: true, message: "Notification marked as read", notification });
    }
    catch (err) {
        console.error("markNotificationAsRead error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.markNotificationAsRead = markNotificationAsRead;
//# sourceMappingURL=notificationController.js.map