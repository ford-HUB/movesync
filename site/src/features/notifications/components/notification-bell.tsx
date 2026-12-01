"use client";

import { Bell, Box, CheckCheck, FilePlus2, FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { errorMessage } from "@/lib/api/api-error";
import { formatDateTime, formatRelative } from "@/lib/format";

import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks/use-notifications";
import type { AdminNotification } from "../schemas/notification-schemas";

const TYPE_META = {
  application_submitted: { icon: FilePlus2, className: "bg-info/10 text-info-strong" },
  application_resubmitted: { icon: FileUp, className: "bg-warning/15 text-warning-strong" },
  vehicle_model_submitted: { icon: Box, className: "bg-info/10 text-info-strong" },
} as const;

type Props = {
  onArrived?: (fresh: AdminNotification[]) => void;
};

export function NotificationBell({ onArrived }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const notifications = useNotifications(onArrived);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unread = notifications.data?.unreadCount ?? 0;
  const items = notifications.data?.items ?? [];

  const openNotification = (notification: AdminNotification) => {
    if (!notification.readAt) markRead.mutate(notification.id);
    setOpen(false);
    const vehicleId = notification.metadata?.vehicleId;
    if (notification.applicationId) router.push(ROUTES.application(notification.applicationId));
    else if (typeof vehicleId === "string") router.push(ROUTES.vehicle(vehicleId));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        >
          <Bell aria-hidden className="size-5" />
          {unread > 0 ? (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-bold text-primary-foreground ring-2 ring-background"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} collisionPadding={16} className="w-[min(380px,calc(100vw-32px))] gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">{unread > 0 ? `${unread} unread` : "You're all caught up"}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread === 0 || markAllRead.isPending}
            onClick={() => markAllRead.mutate(undefined)}
          >
            <CheckCheck aria-hidden />
            Mark all as read
          </Button>
        </div>

        {notifications.isPending ? (
          <div className="space-y-3 p-4" aria-busy>
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex gap-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.error && items.length === 0 ? (
          <div role="alert" className="space-y-3 px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">{errorMessage(notifications.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void notifications.refetch()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted">
              <Bell aria-hidden className="size-5 text-muted-foreground" />
            </span>
            <p className="text-sm font-semibold">No notifications yet</p>
            <p className="text-xs text-muted-foreground">New and resubmitted driver applications show up here.</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[420px]">
            <ul className="divide-y">
              {items.map((item) => (
                <li key={item.id}>
                  <NotificationRow notification={item} onOpen={() => openNotification(item)} />
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({ notification, onOpen }: { notification: AdminNotification; onOpen: () => void }) {
  const meta = TYPE_META[notification.type];
  const Icon = meta.icon;
  const unread = !notification.readAt;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full gap-3 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:bg-muted",
        unread && "bg-accent/40",
      )}
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", meta.className)}>
        <Icon aria-hidden className="size-4" />
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-sm", unread ? "font-semibold" : "font-medium")}>{notification.title}</span>
          {unread ? <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-primary" /> : null}
        </span>
        <span className="line-clamp-2 block text-xs text-muted-foreground">{notification.body}</span>
        <time dateTime={notification.createdAt} title={formatDateTime(notification.createdAt)} className="block text-xs text-muted-foreground">
          {formatRelative(notification.createdAt)}
        </time>
      </span>
    </button>
  );
}
