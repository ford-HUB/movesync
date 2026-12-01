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
import { useDriverTrip, useDriverVehicle, useMySubscription } from '@/hooks/use-driver';

/** Start Trip (driver board #9). */
export function StartTripPage() {
  const { data: vehicle } = useDriverVehicle();
  const { start, trip } = useDriverTrip();
  const { data: subscription } = useMySubscription();
  const blocker = !vehicle
    ? null
    : !vehicle.routeId
      ? 'No route is assigned to your vehicle yet. Contact the administrator.'
      : subscription && !subscription.canStartTrips
        ? 'No active subscription, contact the administrator.'
        : null;

  return (
    <Screen
      header={<ScreenHeader variant="large" title="Start Trip" backHref={ROUTES.driverHome} />}
      footer={
        <View className="gap-2">
          {blocker || start.error ? (
            <Text className="text-center text-xs text-destructive-strong">{blocker ?? start.error?.message}</Text>
          ) : null}
          <Button
            disabled={!vehicle || !!blocker || start.isPending}
            onPress={() => {
              if (trip) return router.replace(ROUTES.driverOngoingTrip);
              start.mutate(undefined, { onSuccess: () => router.replace(ROUTES.driverOngoingTrip) });
            }}>
            <Text>{start.isPending ? 'Starting…' : trip ? 'Continue Trip' : 'Start Trip'}</Text>
          </Button>
        </View>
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
              value={`${vehicle.capacity} seats`}
            />
          </View>
          <InfoCallout>Your location will be shared in real time during the trip.</InfoCallout>
        </View>
      )}
    </Screen>
  );
}
