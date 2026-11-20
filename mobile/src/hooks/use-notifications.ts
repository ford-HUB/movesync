import { useQuery } from '@tanstack/react-query';

import { notificationService } from '@/services/notification-service';

export const notificationKeys = { all: ['notifications'] as const };

export const useNotifications = () =>
  useQuery({ queryKey: notificationKeys.all, queryFn: notificationService.getNotifications });
