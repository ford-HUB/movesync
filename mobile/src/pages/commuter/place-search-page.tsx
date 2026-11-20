import { router, useLocalSearchParams } from 'expo-router';
import { LocateFixedIcon, MapPinIcon, MapPinnedIcon, SearchIcon, XIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceRow } from '@/components/planner/place-row';
import { TripEndpointMarker } from '@/components/planner/trip-endpoint-marker';
import { BackButton } from '@/components/shared/back-button';
import { Icon } from '@/components/ui/icon';
import { BareInput } from '@/components/shared/bare-input';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { SAVED_PLACE_KINDS } from '@/constants/saved-places';
import { CURRENT_LOCATION_NAME, usePlaceSearch, useSavedPlaces } from '@/hooks/use-transit';
import { useTripPlanStore, type TripField } from '@/store/trip-plan-store';
import type { TripEndpoint } from '@/types/transit';

/** Pick a trip's starting point or destination: GPS, map pin, saved place or search. */
export function PlaceSearchPage() {
  const insets = useSafeAreaInsets();
  const { field = 'to', next } = useLocalSearchParams<{ field?: TripField; next?: 'results' }>();
  const [query, setQuery] = useState('');
  const { data: results } = usePlaceSearch(query);
  const { data: saved } = useSavedPlaces();
  const setEndpoint = useTripPlanStore((s) => s.setEndpoint);
  const isFrom = field === 'from';
  const searching = query.trim().length > 0;

  const choose = (endpoint: TripEndpoint) => {
    setEndpoint(field, endpoint);
    const hasDestination = !!useTripPlanStore.getState().to;
    if (next === 'results' && hasDestination) router.replace(ROUTES.commuterPlanResults);
    else if (router.canGoBack()) router.back();
    else router.replace(ROUTES.commuterRoutes);
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-md gap-1 self-center px-5 pb-2 pt-2">
        <View className="flex-row items-center gap-1">
          <BackButton fallbackHref={ROUTES.commuterRoutes} />
          <View className="h-12 flex-1 flex-row items-center gap-3 rounded-xl border border-primary px-4">
            <TripEndpointMarker kind={isFrom ? 'origin' : 'destination'} />
            <BareInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder={isFrom ? 'Choose starting point' : 'Where are you going?'}
              accessibilityLabel={isFrom ? 'Search starting point' : 'Search destination'}
              returnKeyType="search"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search" hitSlop={10}>
                <Icon as={XIcon} size={18} className="text-muted-foreground" />
              </Pressable>
            )}
          </View>
        </View>
        <Text variant="muted" className="pl-12 text-xs">
          {isFrom ? 'Where will you start your trip?' : 'Type a place, landmark or stop.'}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="w-full max-w-md self-center px-5 pb-8"
        keyboardShouldPersistTaps="handled">
        {!searching && (
          <View className="mb-4">
            {isFrom && (
              <PlaceRow
                icon={LocateFixedIcon}
                tone="info"
                title={CURRENT_LOCATION_NAME}
                subtitle="Use GPS"
                onPress={() => choose('current')}
              />
            )}
            <PlaceRow
              icon={MapPinnedIcon}
              title="Choose on map"
              subtitle="Drop a pin anywhere"
              onPress={() => router.replace(routeTo.planPick(field, next))}
            />
            {saved?.map((s, i) => (
              <PlaceRow
                key={s.id}
                icon={SAVED_PLACE_KINDS[s.kind].icon}
                title={s.label}
                subtitle={`${s.place.name} · ${s.place.area}`}
                onPress={() => choose(s.place)}
                last={i === saved.length - 1}
              />
            ))}
          </View>
        )}

        <Text variant="muted" className="pb-1 text-xs font-semibold uppercase tracking-wide">
          {searching ? 'Results' : 'Popular places'}
        </Text>
        {results?.length === 0 ? (
          <View className="items-center gap-1 py-10">
            <Icon as={SearchIcon} size={28} className="text-muted-foreground" />
            <Text className="text-base font-semibold">No places match “{query}”</Text>
            <Text variant="muted" className="text-center">
              Try a nearby landmark, or choose the spot on the map.
            </Text>
          </View>
        ) : (
          results?.map((p, i) => (
            <PlaceRow
              key={p.id}
              icon={MapPinIcon}
              title={p.name}
              subtitle={p.area}
              onPress={() => choose(p)}
              last={i === results.length - 1}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
