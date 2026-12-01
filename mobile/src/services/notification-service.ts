import { apiRequest } from '@/services/api-client';
import type { AppNotification, AppNotificationKind } from '@/types/transit';
import { notificationListSchema } from '@/validators/live-schema';

const KIND_BY_TYPE: Record<string, AppNotificationKind> = {
  vehicle_approaching: 'approaching',
  trip_delayed: 'delay',
  new_route: 'new_route',
  application_rejected: 'delay',
  corrections_requested: 'delay',
  subscription_expiring: 'delay',
};

export const notificationService = {
  getNotifications: async (token: string): Promise<AppNotification[]> => {
    const list = notificationListSchema.parse(await apiRequest('/notifications?limit=50', { token }));
    return list.items.map((item) => ({
      id: item.id,
      kind: KIND_BY_TYPE[item.type] ?? 'route_update',
      title: item.title,
      body: item.body,
      minutesAgo: Math.max(0, Math.round((Date.now() - new Date(item.createdAt).getTime()) / 60_000)),
    }));
  },
  markAllRead: async (token: string) => {
    await apiRequest('/notifications/read-all', { method: 'POST', token });
  },
};
