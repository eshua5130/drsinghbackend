import { Response } from "express";
import { AuthRequest } from "../../types";
export declare const getNotifications: (req: AuthRequest, res: Response) => Promise<void>;
export declare const markAllNotificationsAsRead: (req: AuthRequest, res: Response) => Promise<void>;
export declare const markNotificationAsRead: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=notificationController.d.ts.map