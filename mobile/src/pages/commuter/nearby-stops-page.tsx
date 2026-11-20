import { router } from 'expo-router';
import { LocateFixedIcon } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadingState } from '@/components/shared/misc';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StaticMap } from '@/components/shared/static-map';
import { MapFab } from '@/components/transit/map-fab';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { useNearbyStops, useUserLocation } from '@/hooks/use-transit';

/** Nearby Stops (commuter board #12). */
export function NearbyStopsPage() {
  const insets = useSafeAreaInsets();
  const { data: stops } = useNearbyStops();
  const { data: me } = useUserLocation();

  return (
    <View className="flex-1 bg-background">
      <ScreenHeader title="Nearby Stops" />
      <StaticMap
        className="h-[45%]"
        fitTo={[...(stops ?? []).map((s) => s.coord), ...(me ? [me] : [])]}
        accessibilityLabel="Map of nearby stops"
        markers={[
          ...(stops ?? []).map((s) => ({ id: s.id, kind: 'stop' as const, coord: s.coord, label: s.name })),
          ...(me ? [{ id: 'me', kind: 'user' as const, coord: me }] : []),
        ]}>
        <View className="absolute bottom-3 right-3">
          <MapFab icon={LocateFixedIcon} label="Recenter on my location" />
        </View>
      </StaticMap>
      <ScrollView contentContainerClassName="w-full max-w-md self-center px-5 pt-4" style={{ marginBottom: insets.bottom }}>
        <Text variant="h3" className="mb-1">
          Nearby Stops
        </Text>
        {!stops ? (
          <LoadingState />
        ) : (
          stops.map((s, i) => (
            <Pressable
              key={s.id}
              onPress={() => router.push(routeTo.commuterSearch({ q: s.name }))}
              accessibilityRole="button"
              accessibilityLabel={`${s.name}, ${s.distanceKm} kilometers away`}
              className={`min-h-14 flex-row items-center gap-3 active:bg-muted ${i < stops.length - 1 ? 'border-b border-border' : ''}`}>
              <View className="size-4 rounded-full border-[3px] border-info bg-background" />
              <Text className="flex-1 text-base">{s.name}</Text>
              <Text variant="muted">{s.distanceKm} km</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}
