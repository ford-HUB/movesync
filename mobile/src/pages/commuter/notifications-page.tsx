import { BusFrontIcon, ClockAlertIcon, RouteIcon, SparklesIcon, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { TONE_CLASSES, type StatusTone } from '@/constants/status';
import { useNotifications } from '@/hooks/use-notifications';
import { cn } from '@/lib/utils';
import type { AppNotificationKind } from '@/types/transit';

const KIND: Record<AppNotificationKind, { icon: LucideIcon; tone: StatusTone }> = {
  approaching: { icon: BusFrontIcon, tone: 'info' },
  route_update: { icon: RouteIcon, tone: 'success' },
  delay: { icon: ClockAlertIcon, tone: 'destructive' },
  new_route: { icon: SparklesIcon, tone: 'success' },
};

function timeAgo(min: number) {
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return `${h} hour${h > 1 ? 's' : ''} ago`;
}

/** Notifications (commuter board #14). */
export function NotificationsPage() {
  const { data } = useNotifications();

  return (
    <Screen header={<ScreenHeader title="Notifications" />}>
      {!data ? (
        <LoadingState />
      ) : (
        data.map((n, i) => {
          const k = KIND[n.kind];
          return (
            <View
              key={n.id}
              className={cn('flex-row gap-3 py-4', i < data.length - 1 && 'border-b border-border')}>
              <View className={cn('size-10 items-center justify-center rounded-full', TONE_CLASSES[k.tone].solid)}>
                <Icon as={k.icon} size={20} className="text-white" />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-semibold">{n.title}</Text>
                <Text variant="muted">{n.body}</Text>
                <Text variant="muted" className="text-xs">
                  {timeAgo(n.minutesAgo)}
                </Text>
              </View>
            </View>
          );
        })
      )}
    </Screen>
  );
}
