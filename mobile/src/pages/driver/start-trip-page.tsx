import { router } from 'expo-router';
import { RouteIcon, UsersIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { InfoCallout } from '@/components/shared/info-callout';
import { InfoRow } from '@/components/shared/info-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useTripStore } from '@/store/trip-store';

/** Start Trip (driver board #9). */
export function StartTripPage() {
  const { data: vehicle } = useDriverVehicle();
  const startTrip = useTripStore((s) => s.startTrip);

  return (
    <Screen
      header={<ScreenHeader variant="large" title="Start Trip" backHref={ROUTES.driverHome} />}
      footer={
        <Button
          disabled={!vehicle}
          onPress={() => {
            startTrip();
            router.replace(ROUTES.driverOngoingTrip);
          }}>
          <Text>Start Trip</Text>
        </Button>
      }>
      {!vehicle ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <DriverVehicleCard vehicle={vehicle} subtitle={vehicle.assignedRoute} />
          <View className="rounded-2xl border border-border px-4 py-1">
            <InfoRow icon={RouteIcon} iconClassName="text-primary" label="Assigned Route" value={vehicle.assignedRoute} />
            <View className="h-px bg-border" />
            <InfoRow
              icon={UsersIcon}
              iconClassName="text-primary"
              label="Vehicle Capacity"
              value={<Text className="text-lg font-bold">{vehicle.capacity} seats</Text>}
            />
          </View>
          <InfoCallout>Your location will be shared in real time during the trip.</InfoCallout>
        </View>
      )}
    </Screen>
  );
}
