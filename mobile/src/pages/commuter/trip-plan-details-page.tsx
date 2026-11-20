import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { TripLegChips } from '@/components/planner/trip-leg-chips';
import { TripMap, TripMapLegend } from '@/components/planner/trip-map';
import { TripSteps } from '@/components/planner/trip-steps';
import { InfoCallout } from '@/components/shared/info-callout';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { useResolvedEndpoint, useTripPlan } from '@/hooks/use-transit';
import { formatClockTime, formatDuration } from '@/lib/format';
import { rideLegs, rideName } from '@/lib/trip';
import { useCommuterStore } from '@/store/commuter-store';
import { useTripPlanStore } from '@/store/trip-plan-store';

/** One trip option, step by step, with the live vehicle to catch. */
export function TripPlanDetailsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { from, to } = useTripPlanStore();
  const fromPlace = useResolvedEndpoint(from);
  const toPlace = useResolvedEndpoint(to);
  const { data: options, isLoading } = useTripPlan(fromPlace, toPlace);
  const myRideId = useCommuterStore((s) => s.myRideVehicleId);
  const setMyRide = useCommuterStore((s) => s.setMyRide);
  const [justSet, setJustSet] = useState(false);
  const option = options?.find((o) => o.id === id);
  const firstRide = option ? rideLegs(option)[0] : undefined;
  const liveId = firstRide?.nextVehicleId;
  const isMyRide = !!liveId && liveId === myRideId;

  const header = <ScreenHeader title="Trip details" backHref={ROUTES.commuterPlanResults} />;

  if (isLoading || !fromPlace || !toPlace) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (!option) {
    return (
      <Screen
        header={header}
        footer={
          <Button onPress={() => router.replace(ROUTES.commuterRoutes)}>
            <Text>Plan a new trip</Text>
          </Button>
        }>
        <View className="items-center gap-2 py-16">
          <Text className="text-lg font-semibold">This trip option has changed</Text>
          <Text variant="muted" className="text-center">
            Vehicles moved since you opened it. Plan the trip again to see the latest options.
          </Text>
        </View>
      </Screen>
    );
  }

  const name = firstRide ? rideName(firstRide.vehicleType, firstRide.routeCode) : undefined;

  return (
    <Screen
      header={header}
      contentClassName="px-5"
      footer={
        liveId && name ? (
          <>
            <Button onPress={() => router.push(routeTo.tracking(liveId))}>
              <Text>Track {name} live</Text>
            </Button>
            <Button
              variant="outline"
              disabled={isMyRide}
              onPress={() => {
                setMyRide(liveId);
                setJustSet(true);
              }}>
              <Text>{isMyRide ? (justSet ? 'Set as My Ride ✓' : 'This is My Ride') : 'Set as My Ride'}</Text>
            </Button>
          </>
        ) : firstRide ? (
          <Button variant="outline" onPress={() => router.push(routeTo.transitRoute(firstRide.routeId))}>
            <Text>View {name} route</Text>
          </Button>
        ) : undefined
      }>
      <View className="gap-5 pt-1">
        <TripMap from={fromPlace} to={toPlace} option={option} className="h-56 rounded-2xl border border-border">
          <View className="absolute bottom-2 left-2">
            <TripMapLegend />
          </View>
        </TripMap>

        <View className="gap-3">
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="text-3xl font-bold">{formatDuration(option.totalMin)}</Text>
              <Text variant="muted">Arrive around {formatClockTime(option.totalMin)}</Text>
            </View>
            <View className="items-end">
              <Text className="text-2xl font-bold">{firstRide ? `₱${option.fare}` : 'Free'}</Text>
              <Text variant="muted" className="text-xs">
                {firstRide ? 'estimated fare' : 'walk only'}
              </Text>
            </View>
          </View>
          <TripLegChips legs={option.legs} />
        </View>

        <View className="h-px bg-border" />

        <TripSteps option={option} fromName={fromPlace.name} toName={toPlace.name} />

        {firstRide && (
          <InfoCallout title="Good to know">
            Fares follow the standard fare matrix and are estimates. Bring coins or small bills, and tell the driver
            where you’ll get off.
          </InfoCallout>
        )}
      </View>
    </Screen>
  );
}
