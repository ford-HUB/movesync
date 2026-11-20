import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, HandIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TripEndpointMarker } from '@/components/planner/trip-endpoint-marker';
import { StaticMap } from '@/components/shared/static-map';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useReverseGeocode, useRoutes, useUserLocation } from '@/hooks/use-transit';
import { isPlace, useTripPlanStore, type TripField } from '@/store/trip-plan-store';
import type { LatLng } from '@/types/transit';

/** Drop a pin on the map to set the trip's starting point or destination. */
export function MapPickerPage() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { field = 'to', next } = useLocalSearchParams<{ field?: TripField; next?: 'results' }>();
  const current = useTripPlanStore((s) => s[field]);
  const setEndpoint = useTripPlanStore((s) => s.setEndpoint);
  const { data: me } = useUserLocation();
  const { data: routes } = useRoutes();
  const initialPin = isPlace(current) ? current.coord : undefined;
  const [pin, setPin] = useState<LatLng | undefined>(initialPin);
  const { data: place, isFetching } = useReverseGeocode(pin);
  const isFrom = field === 'from';
  const stops = routes?.flatMap((r) => r.stops) ?? [];

  const confirm = () => {
    if (!place) return;
    setEndpoint(field, place);
    const hasDestination = !!useTripPlanStore.getState().to;
    if (next === 'results' && hasDestination) router.replace(ROUTES.commuterPlanResults);
    else if (router.canGoBack()) router.back();
    else router.replace(ROUTES.commuterRoutes);
  };

  return (
    <View className="flex-1 bg-background">
      <StaticMap
        className="flex-1"
        center={initialPin ?? me}
        zoom={13.5}
        onMapPress={setPin}
        accessibilityLabel={isFrom ? 'Map to choose your starting point' : 'Map to choose your destination'}
        markers={[
          ...stops.map((s) => ({ id: `${s.id}-hint`, kind: 'stop' as const, coord: s.coord, label: s.name })),
          ...(me ? [{ id: 'me', kind: 'user' as const, coord: me }] : []),
          ...(pin ? [{ id: 'pin', kind: 'pin' as const, coord: pin, label: 'Dropped pin' }] : []),
        ]}>
        <View pointerEvents="box-none" className="absolute left-0 right-0 px-4" style={{ top: insets.top + 8 }}>
          <View className="w-full max-w-md flex-row items-center gap-2 self-center rounded-full bg-background px-2 shadow-md shadow-black/15">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.commuterRoutes))}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon as={ArrowLeftIcon} size={22} />
            </Pressable>
            <View className="h-12 flex-1 flex-row items-center gap-2">
              <Icon as={HandIcon} size={18} className="text-muted-foreground" />
              <Text className="flex-1 text-sm">
                Tap the map to drop your {isFrom ? 'starting point' : 'destination'}
              </Text>
            </View>
          </View>
        </View>

        <View pointerEvents="box-none" className="absolute bottom-0 left-0 right-0 px-4" style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="w-full max-w-md gap-4 self-center rounded-2xl bg-background p-4 shadow-lg shadow-black/15">
            {pin ? (
              <View className="flex-row items-center gap-3">
                <TripEndpointMarker kind={isFrom ? 'origin' : 'destination'} />
                <View className="flex-1">
                  {isFetching || !place ? (
                    <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start' }} />
                  ) : (
                    <>
                      <Text className="text-base font-semibold" numberOfLines={1}>
                        {place.name}
                      </Text>
                      <Text variant="muted" className="text-xs" numberOfLines={1}>
                        {place.area}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            ) : (
              <View className="gap-1">
                <Text className="text-base font-semibold">No pin yet</Text>
                <Text variant="muted">
                  Tap anywhere on the map. The blue circles are stops where you can ride.
                </Text>
              </View>
            )}
            <Button onPress={confirm} disabled={!place || isFetching}>
              <Text>{isFrom ? 'Set as starting point' : 'Set as destination'}</Text>
            </Button>
          </View>
        </View>
      </StaticMap>
    </View>
  );
}
