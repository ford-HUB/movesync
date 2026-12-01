import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRightIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { RideChip } from '@/components/planner/trip-leg-chips';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { StaticMap } from '@/components/shared/static-map';
import { StopTimeline } from '@/components/shared/stop-timeline';
import { VehicleListItem } from '@/components/transit/vehicle-list-item';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useRouteSummary, useVehicleSearch } from '@/hooks/use-transit';
import { discountedFare, fareDiscountPercent } from '@/lib/fares';
import { formatPeso } from '@/lib/format';
import { rideName } from '@/lib/trip';
import { useTripPlanStore } from '@/store/trip-plan-store';

/** A route from the directory: its stops on the map and the vehicles running it now. */
export function RouteDetailsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: route } = useRouteSummary(id);
  const { data: vehicles } = useVehicleSearch({ routeId: id, sort: 'eta' });
  const setTrip = useTripPlanStore((s) => s.setTrip);
  const [tab, setTab] = useState<'stops' | 'vehicles'>('stops');

  if (!route) {
    return (
      <Screen header={<ScreenHeader title="Route" backHref={ROUTES.commuterRoutes} />}>
        <LoadingState />
      </Screen>
    );
  }

  const name = rideName(route.vehicleType, route.code);
  const terminal = route.stops[route.stops.length - 1];

  return (
    <Screen
      header={<ScreenHeader title={name} backHref={ROUTES.commuterRoutes} />}
      contentClassName="px-5"
      footer={
        <Button
          onPress={() => {
            setTrip({
              from: 'current',
              to: { id: `stop:${terminal.id}`, name: terminal.name, area: route.direction, coord: terminal.coord },
            });
            router.push(ROUTES.commuterPlanResults);
          }}>
          <Text>Plan a trip to {terminal.name}</Text>
        </Button>
      }>
      <View className="gap-4 pt-1">
        <StaticMap
          className="h-52 rounded-2xl border border-border"
          fitTo={route.stops.map((s) => s.coord)}
          accessibilityLabel={`Map of ${name}`}
          paths={[{ id: 'route', coords: route.stops.map((s) => s.coord) }]}
          markers={[
            ...route.stops.map((s) => ({ id: s.id, kind: 'stop' as const, coord: s.coord, label: s.name })),
            ...(vehicles ?? []).map((v) => ({
              id: v.id,
              kind: 'vehicle' as const,
              coord: v.coord,
              vehicleType: v.type,
              label: `${v.name}, ${OCCUPANCY_STATUS[v.occupancy].label}`,
              onPress: () => router.push(routeTo.vehicle(v.id)),
            })),
          ]}
        />

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <RideChip type={route.vehicleType} code={route.code} />
            <Text variant="muted" className="text-xs">
              {route.direction}
            </Text>
          </View>
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Text className="text-xl font-bold">{route.origin}</Text>
            <Icon as={ArrowRightIcon} size={18} className="text-muted-foreground" />
            <Text className="text-xl font-bold">{route.destination}</Text>
          </View>
        </View>

        <View className="flex-row gap-2">
          <Stat value={String(route.stops.length)} label="Stops" />
          <Stat value={`${route.distanceKm} km`} label="Length" />
          <Stat value={formatPeso(route.fare.min, route.fare.max)} label="Estimated fare" />
          <Stat value={String(route.activeVehicles)} label="Running" />
        </View>
        <Text variant="muted" className="text-xs">
          Students, seniors and PWD pay {formatPeso(discountedFare(route.fare.min), discountedFare(route.fare.max))} ({fareDiscountPercent()}% off with a valid ID).
        </Text>

        <SegmentedControl
          options={[
            { value: 'stops', label: 'Stops' },
            { value: 'vehicles', label: `Vehicles (${vehicles?.length ?? 0})` },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'stops' ? (
          <StopTimeline stops={route.stops} currentIndex={-1} />
        ) : !vehicles ? (
          <LoadingState />
        ) : vehicles.length === 0 ? (
          <Text variant="muted" className="py-8 text-center">
            No vehicles on this route right now.
          </Text>
        ) : (
          <View className="gap-3">
            {vehicles.map((v) => (
              <VehicleListItem key={v.id} vehicle={v} variant="result" onPress={() => router.push(routeTo.vehicle(v.id))} />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 items-center gap-0.5 rounded-xl bg-muted px-1 py-3">
      <Text className="text-sm font-bold" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="muted" className="text-xs">
        {label}
      </Text>
    </View>
  );
}
