import { router, useLocalSearchParams } from 'expo-router';
import { CompassIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { StaticMap } from '@/components/shared/static-map';
import { StopTimeline } from '@/components/shared/stop-timeline';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { useTransitRoute, useVehicle } from '@/hooks/use-transit';
import { stopTimelineItems } from '@/pages/commuter/timeline';

/** Route & Destination (commuter board #5). */
export function VehicleRoutePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: v } = useVehicle(id);
  const { data: route } = useTransitRoute(v?.routeId);
  const [tab, setTab] = useState<'route' | 'stops'>('route');

  return (
    <Screen
      header={<ScreenHeader title={v?.name} />}
      footer={
        route &&
        v && (
          <>
            <View className="h-12 flex-row items-center justify-center gap-2 rounded-full bg-foreground px-4">
              <Icon as={CompassIcon} size={18} className="text-background" />
              <Text className="text-sm font-semibold text-background">Direction: {route.direction}</Text>
            </View>
            <Button variant="outline" onPress={() => router.push(routeTo.vehicleOccupancy(v.id))}>
              <Text>Check Occupancy</Text>
            </Button>
          </>
        )
      }>
      {!v || !route ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-1">
          <SegmentedControl
            options={[
              { value: 'route', label: 'Route' },
              { value: 'stops', label: 'Stops' },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'route' ? (
            <StopTimeline stops={stopTimelineItems(route, v)} currentIndex={v.currentStopIndex} />
          ) : (
            <StaticMap
              className="h-96 rounded-2xl border border-border"
              fitTo={route.stops.map((s) => s.coord)}
              accessibilityLabel={`Map of ${route.name} stops`}
              paths={[{ id: 'route', coords: route.stops.map((s) => s.coord) }]}
              markers={[
                ...route.stops.map((s) => ({ id: s.id, kind: 'stop' as const, coord: s.coord, label: s.name })),
                { id: v.id, kind: 'vehicle' as const, coord: v.coord, vehicleType: v.type, label: v.name },
              ]}
            />
          )}
        </View>
      )}
    </Screen>
  );
}
