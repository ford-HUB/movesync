import { useLocalSearchParams } from 'expo-router';
import { CalendarIcon, ClockIcon, MapPinIcon, UsersIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useDriverVehicle, useTripHistory } from '@/hooks/use-driver';
import { formatDate, formatDuration } from '@/lib/format';
import type { TripRecord } from '@/types/driver';

export function DriverTripDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: vehicle } = useDriverVehicle();
  const { data: history } = useTripHistory();
  const trip: TripRecord | undefined = id === 'latest' ? history?.[0] : history?.find((t) => t.id === id);

  return (
    <Screen header={<ScreenHeader title="Trip Details" />}>
      {!trip || !vehicle ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <DriverVehicleCard vehicle={vehicle} subtitle={trip.route} badge={<OccupancyBadge status={trip.finalOccupancy} />} />
          <View className="rounded-2xl border border-border px-4">
            <KeyValueRow icon={CalendarIcon} label="Trip Date" value={`${formatDate(trip.date)}, ${trip.startTime}`} />
            <KeyValueRow icon={ClockIcon} label="Trip Duration" value={formatDuration(trip.durationMin)} />
            <KeyValueRow icon={MapPinIcon} label="Route" value={trip.route} />
            <KeyValueRow
              icon={UsersIcon}
              label="Final Occupancy"
              value={
                trip.finalOccupancyCount === null
                  ? OCCUPANCY_STATUS[trip.finalOccupancy].label
                  : `${trip.finalOccupancyCount} / ${trip.capacity}`
              }
              last
            />
          </View>
        </View>
      )}
    </Screen>
  );
}
