import { Response } from "express";
import { AuthRequest } from "../../types";
import Notification from "../../models/Notification";

// GET /api/jobseeker/notifications
export const getNotifications = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const notifications = await Notification.find({ recipient: req.user!.id })
      .sort({ createdAt: -1 });

    res.json({ success: true, notifications });
  } catch (err) {
    console.error("getNotifications error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/jobseeker/notifications/read-all
export const markAllNotificationsAsRead = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    await Notification.updateMany(
      { recipient: req.user!.id, isUnread: true },
      { isUnread: false }
    );

    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    console.error("markAllNotificationsAsRead error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /api/jobseeker/notifications/:id/read
export const markNotificationAsRead = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user!.id },
      { isUnread: false },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }

    res.json({ success: true, message: "Notification marked as read", notification });
  } catch (err) {
    console.error("markNotificationAsRead error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

