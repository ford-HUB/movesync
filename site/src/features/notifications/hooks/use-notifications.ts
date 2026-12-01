"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import type { AdminNotification, NotificationList } from "../schemas/notification-schemas";
import { notificationsService } from "../services/notifications-service";
import { notificationKeys } from "./notification-keys";

const POLL_INTERVAL_MS = 30_000;

export function useNotifications(onArrived?: (fresh: AdminNotification[]) => void) {
  const query = useQuery({
    queryKey: notificationKeys.list(),
    queryFn: notificationsService.list,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });

  const seen = useRef<Set<string> | null>(null);
  const latestHandler = useRef(onArrived);

  useEffect(() => {
    latestHandler.current = onArrived;
  }, [onArrived]);

  useEffect(() => {
    const items = query.data?.items;
    if (!items) return;
    if (seen.current === null) {
      seen.current = new Set(items.map((item) => item.id));
      return;
    }
    const known = seen.current;
    const fresh = items.filter((item) => !known.has(item.id) && !item.readAt);
    for (const item of items) known.add(item.id);
    if (fresh.length > 0) latestHandler.current?.(fresh);
  }, [query.data]);

  return query;
}

function useNotificationMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<NotificationList>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => queryClient.setQueryData(notificationKeys.list(), data),
    onError: (error) => toast.error(error.message),
  });
}

export const useMarkNotificationRead = () => useNotificationMutation(notificationsService.markRead);

export const useMarkAllNotificationsRead = () => useNotificationMutation(() => notificationsService.markAllRead());
