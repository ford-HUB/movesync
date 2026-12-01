import { z } from "zod";

export const NOTIFICATION_TYPES = ["application_submitted", "application_resubmitted", "vehicle_model_submitted"] as const;

export const notificationSchema = z.object({
  id: z.string(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string(),
  body: z.string(),
  applicationId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export const notificationListSchema = z.object({
  items: z.array(notificationSchema),
  unreadCount: z.number().int().nonnegative(),
});

export type AdminNotification = z.infer<typeof notificationSchema>;
export type NotificationList = z.infer<typeof notificationListSchema>;
