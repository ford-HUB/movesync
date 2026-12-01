import { apiRequest } from "@/lib/api/api-client";

import { notificationListSchema } from "../schemas/notification-schemas";

export const NOTIFICATION_PAGE_SIZE = 20;

const params = { limit: NOTIFICATION_PAGE_SIZE };

export const notificationsService = {
  list: () => apiRequest(notificationListSchema, { method: "GET", url: "/notifications", params }),

  markRead: (id: string) =>
    apiRequest(notificationListSchema, { method: "PATCH", url: `/notifications/${id}/read`, params }),

  markAllRead: () => apiRequest(notificationListSchema, { method: "POST", url: "/notifications/read-all", params }),
};
