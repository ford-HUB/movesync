import { View } from 'react-native';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StaticMap } from '@/components/shared/static-map';
import { StopTimeline } from '@/components/shared/stop-timeline';
import { Text } from '@/components/ui/text';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useTransitRoute } from '@/hooks/use-transit';

/** Assigned Route — composed from the map (yellow assigned route) + stop timeline. */
export function AssignedRoutePage() {
  const { data: vehicle } = useDriverVehicle();
  const { data: route } = useTransitRoute(vehicle?.routeId);

  return (
    <Screen header={<ScreenHeader title="Assigned Route" />}>
      {!route ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <StaticMap
            className="h-64 rounded-2xl border border-border"
            fitTo={route.stops.map((s) => s.coord)}
            accessibilityLabel={`Map of ${route.name}`}
            paths={[{ id: 'assigned', coords: route.stops.map((s) => s.coord), color: 'primary' }]}
            markers={route.stops.map((s) => ({ id: s.id, kind: 'stop' as const, coord: s.coord, label: s.name }))}
          />
          <View className="flex-row items-center justify-between">
            <Text variant="h3">{route.name}</Text>
            <Text variant="muted">{route.distanceKm} km</Text>
          </View>
          <StopTimeline
            stops={route.stops.map((s, i) => ({
              id: s.id,
              name: s.name,
              meta: i === 0 ? 'Start' : i === route.stops.length - 1 ? 'End' : undefined,
            }))}
          />
        </View>
      )}
    </Screen>
  );
}
