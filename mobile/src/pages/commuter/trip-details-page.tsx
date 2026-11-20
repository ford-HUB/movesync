import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRightIcon, ClockIcon, FlagIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { useTransitRoute, useVehicle } from '@/hooks/use-transit';
import { cn } from '@/lib/utils';

/** Trip Details / ETA (commuter board #13). */
export function TripDetailsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: v } = useVehicle(id);
  const { data: route } = useTransitRoute(v?.routeId);

  return (
    <Screen
      header={<ScreenHeader title="Trip Details" />}
      footer={
        v && (
          <Button onPress={() => router.push(routeTo.vehicleRoute(v.id))}>
            <Text>View Full Route</Text>
          </Button>
        )
      }>
      {!v || !route ? (
        <LoadingState />
      ) : (
        <View className="gap-5 pt-2">
          <Pressable
            onPress={() => router.push(routeTo.vehicle(v.id))}
            accessibilityRole="button"
            className="flex-row items-center gap-3 rounded-2xl border border-border p-4 active:bg-muted">
            <VehicleAvatar type={v.type} />
            <View className="flex-1">
              <Text className="text-base font-semibold">{v.name}</Text>
              <Text variant="muted">{v.routeName}</Text>
            </View>
            <Icon as={ChevronRightIcon} size={20} className="text-muted-foreground" />
          </Pressable>

          <View className="rounded-2xl border border-border px-4">
            <TripRow dot="hollow" label="Current Stop" value={route.stops[v.currentStopIndex]?.name ?? '—'} />
            <TripRow dot="filled" label="Next Stop" value={route.stops[v.currentStopIndex + 1]?.name ?? 'End'} />
            <TripRow icon={ClockIcon} label="ETA" value={`${v.etaMin} min`} big />
            <TripRow icon={FlagIcon} label="Total Stops" value={String(route.stops.length)} big last />
          </View>
        </View>
      )}
    </Screen>
  );
}

function TripRow({
  label,
  value,
  dot,
  icon,
  big,
  last,
}: {
  label: string;
  value: string;
  dot?: 'hollow' | 'filled';
  icon?: typeof ClockIcon;
  big?: boolean;
  last?: boolean;
}) {
  return (
    <View className={cn('min-h-16 flex-row items-center gap-3 py-3', !last && 'border-b border-border')}>
      <View className="w-6 items-center">
        {dot && (
          <View className={cn('size-4 rounded-full border-2 border-success', dot === 'filled' ? 'bg-success' : 'bg-background')} />
        )}
        {icon && <Icon as={icon} size={20} className="text-muted-foreground" />}
      </View>
      <View className="flex-1">
        <Text variant="muted" className="text-xs">
          {label}
        </Text>
        <Text className={big ? 'text-xl font-bold' : 'text-base font-semibold'}>{value}</Text>
      </View>
    </View>
  );
}
