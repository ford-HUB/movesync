import { router } from 'expo-router';
import { CalendarIcon, ClockIcon, MapPinIcon, UsersIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { InfoCallout } from '@/components/shared/info-callout';
import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDriverVehicle } from '@/hooks/use-driver';
import { formatDate, formatDuration } from '@/lib/format';
import { useTripStore } from '@/store/trip-store';

/** End Trip confirmation (driver board #12). */
export function EndTripPage() {
  const { data: vehicle } = useDriverVehicle();
  const trip = useTripStore((s) => s.activeTrip);
  const endTrip = useTripStore((s) => s.endTrip);

  return (
    <Screen
      header={<ScreenHeader variant="large" title="End Trip" />}
      footer={
        <>
          <Button
            variant="destructive"
            disabled={!trip}
            onPress={() => {
              endTrip();
              router.dismissAll();
              router.replace(ROUTES.driverTripCompleted);
            }}>
            <Text>End Trip</Text>
          </Button>
          <Button variant="outline" onPress={() => router.back()}>
            <Text>Cancel</Text>
          </Button>
        </>
      }>
      {!vehicle || !trip ? (
        <LoadingState label={trip ? 'Loading…' : 'No trip in progress.'} />
      ) : (
        <View className="gap-4 pt-2">
          <DriverVehicleCard vehicle={vehicle} subtitle={vehicle.assignedRoute} />
          <View className="rounded-2xl border border-border px-4">
            <KeyValueRow icon={CalendarIcon} label="Trip Date" value={formatDate(new Date(trip.startedAt))} />
            <KeyValueRow
              icon={ClockIcon}
              label="Trip Duration"
              value={formatDuration((Date.now() - trip.startedAt) / 60_000)}
            />
            <KeyValueRow icon={MapPinIcon} label="Route" value={vehicle.assignedRoute} />
            <KeyValueRow
              icon={UsersIcon}
              label="Final Occupancy"
              value={`${trip.occupancyCount} / ${vehicle.capacity}`}
              last
            />
          </View>
          <InfoCallout>Are you sure you want to end this trip?</InfoCallout>
        </View>
      )}
    </Screen>
  );
}
