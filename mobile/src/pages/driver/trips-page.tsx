import { router } from 'expo-router';
import { ChevronRightIcon, PlayIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { useDriverTrip, useTripHistory } from '@/hooks/use-driver';
import { formatDate, formatDuration } from '@/lib/format';

/** My Trips / Trip History — not drawn on the board; composed from list + badge patterns. */
export function DriverTripsPage() {
  const { data: trips } = useTripHistory();
  const onDuty = !!useDriverTrip().trip;

  return (
    <Screen header={<ScreenHeader title="My Trips" showBack={false} />} bottomInset={false}>
      <View className="gap-3 pt-2">
        {onDuty && (
          <Pressable
            onPress={() => router.push(ROUTES.driverOngoingTrip)}
            accessibilityRole="button"
            className="flex-row items-center gap-3 rounded-2xl bg-primary p-4 active:opacity-90">
            <Icon as={PlayIcon} size={22} className="text-primary-foreground" />
            <Text className="flex-1 text-base font-semibold text-primary-foreground">Trip in progress — open</Text>
            <Icon as={ChevronRightIcon} size={20} className="text-primary-foreground" />
          </Pressable>
        )}
        {!trips ? (
          <LoadingState />
        ) : (
          trips.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => router.push(routeTo.driverTrip(t.id))}
              accessibilityRole="button"
              className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4 active:bg-muted">
              <View className="flex-1 gap-1">
                <Text className="text-base font-semibold">{t.route}</Text>
                <Text variant="muted" className="text-xs">
                  {formatDate(t.date)} • {t.startTime} • {formatDuration(t.durationMin)}
                </Text>
                <View className="flex-row items-center gap-2">
                  <OccupancyBadge status={t.finalOccupancy} />
                  {t.finalOccupancyCount !== null && (
                    <Text variant="muted" className="text-xs">
                      {t.finalOccupancyCount} / {t.capacity}
                    </Text>
                  )}
                </View>
              </View>
              <Icon as={ChevronRightIcon} size={20} className="text-muted-foreground" />
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
