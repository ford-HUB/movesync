import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadingState } from '@/components/shared/misc';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StaticMap } from '@/components/shared/static-map';
import { PathLegendItem } from '@/components/transit/path-legend';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useTransitRoute, useUserLocation, useVehicle } from '@/hooks/use-transit';

/** Predicted Route — Live Tracking (commuter board #8). */
export function TrackingPage() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: v } = useVehicle(id);
  const { data: route } = useTransitRoute(v?.routeId);
  const { data: me } = useUserLocation();

  if (!v || !route) {
    return (
      <View className="flex-1 bg-background">
        <ScreenHeader title="Live Tracking" />
        <LoadingState />
      </View>
    );
  }

  const upcoming = route.stops.slice(v.currentStopIndex + 1);
  const nextStop = upcoming[0];
  const predicted = [v.coord, ...upcoming.map((s) => s.coord)];

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Live Tracking" />
      <StaticMap
        className="flex-1"
        fitTo={[...v.traveledPath, ...predicted]}
        accessibilityLabel={`Live map of ${v.name}`}
        paths={[
          { id: 'actual', coords: v.traveledPath, variant: 'solid' },
          { id: 'predicted', coords: predicted, variant: 'dashed' },
        ]}
        markers={[
          ...route.stops.map((s) => ({ id: s.id, kind: 'stop' as const, coord: s.coord, label: s.name })),
          {
            id: v.id,
            kind: 'vehicle' as const,
            coord: v.coord,
            vehicleType: v.type,
            label: v.name,
            ringTone: OCCUPANCY_STATUS[v.occupancy].tone,
          },
          ...(me ? [{ id: 'me', kind: 'user' as const, coord: me }] : []),
        ]}
      />
      <View className="w-full max-w-md gap-3 self-center px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
        <View className="flex-row items-center justify-center gap-5" accessibilityLabel="Legend">
          <PathLegendItem kind="solid" label="Actual Path" />
          <PathLegendItem kind="dashed" label="Predicted Path" />
          <PathLegendItem kind="stop" label="Stops" />
        </View>
        <Pressable
          onPress={() => router.push(routeTo.tripDetails(v.id))}
          accessibilityRole="button"
          accessibilityLabel={`ETA to next stop ${v.etaMin} minutes, next stop ${nextStop?.name}. Open trip details.`}
          className="flex-row rounded-2xl border border-border bg-card p-4 active:bg-muted">
          <View className="flex-1 gap-1 border-r border-border">
            <Text variant="muted" className="text-xs">
              ETA to Next Stop
            </Text>
            <Text className="text-3xl font-bold">{v.etaMin} min</Text>
          </View>
          <View className="flex-1 gap-1 pl-4">
            <Text variant="muted" className="text-xs">
              Next Stop
            </Text>
            <Text className="text-base font-semibold">{nextStop?.name ?? route.destination}</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
