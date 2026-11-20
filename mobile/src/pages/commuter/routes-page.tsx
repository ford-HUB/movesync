import { router } from 'expo-router';
import { ClockIcon, MapPinnedIcon, type LucideIcon } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { HowItWorksCard } from '@/components/planner/how-it-works-card';
import { TripPlannerCard } from '@/components/planner/trip-planner-card';
import { SectionHeader } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { SAVED_PLACE_KINDS } from '@/constants/saved-places';
import { CURRENT_LOCATION_NAME, useSavedPlaces } from '@/hooks/use-transit';
import { isPlace, useTripPlanStore, type RecentTrip } from '@/store/trip-plan-store';
import type { TripEndpoint } from '@/types/transit';

const endpointName = (e: TripEndpoint) => (e === 'current' ? CURRENT_LOCATION_NAME : e.name);

/** Routes tab: plan a trip (From → To), saved places and recent trips. */
export function CommuterRoutesPage() {
  const { from, to, recent, swap, setEndpoint, setTrip } = useTripPlanStore();
  const { data: saved } = useSavedPlaces();

  const goTo = (endpoint: TripEndpoint) => {
    setEndpoint('to', endpoint);
    router.push(ROUTES.commuterPlanResults);
  };
  const openRecent = (trip: RecentTrip) => {
    setTrip(trip);
    router.push(ROUTES.commuterPlanResults);
  };

  return (
    <Screen bottomInset={false} contentClassName="px-5">
      <View className="gap-6 pb-4 pt-6">
        <View className="gap-3">
          <View className="gap-1">
            <Text variant="h2">Where are you going?</Text>
            <Text variant="muted">We’ll find the jeepneys, buses and UV Express that can take you there.</Text>
          </View>
          <TripPlannerCard
            from={endpointName(from)}
            to={to ? endpointName(to) : undefined}
            onPressFrom={() => router.push(routeTo.planPlace('from', 'results'))}
            onPressTo={() => router.push(routeTo.planPlace('to', 'results'))}
            onSwap={() => {
              swap();
              router.push(ROUTES.commuterPlanResults);
            }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            <QuickChip icon={MapPinnedIcon} label="Choose on map" onPress={() => router.push(routeTo.planPick('to', 'results'))} />
            {saved?.map((s) => (
              <QuickChip key={s.id} icon={SAVED_PLACE_KINDS[s.kind].icon} label={s.label} onPress={() => goTo(s.place)} />
            ))}
          </ScrollView>
        </View>

        {recent.length > 0 ? (
          <View className="gap-1">
            <SectionHeader title="Recent trips" />
            {recent.map((trip, i) => (
              <Pressable
                key={i}
                onPress={() => openRecent(trip)}
                accessibilityRole="button"
                accessibilityLabel={`Plan again: ${endpointName(trip.from)} to ${endpointName(trip.to)}`}
                className="min-h-14 flex-row items-center gap-3 border-b border-border py-2 active:bg-muted">
                <View className="size-10 items-center justify-center rounded-full bg-muted">
                  <Icon as={ClockIcon} size={18} className="text-muted-foreground" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-medium" numberOfLines={1}>
                    {endpointName(trip.to)}
                  </Text>
                  <Text variant="muted" className="text-xs" numberOfLines={1}>
                    From {endpointName(trip.from)}
                    {isPlace(trip.to) ? ` · ${trip.to.area}` : ''}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <HowItWorksCard />
        )}
      </View>
    </Screen>
  );
}

function QuickChip({ icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="h-10 flex-row items-center gap-2 rounded-full border border-border bg-background px-4 active:bg-muted">
      <Icon as={icon} size={16} />
      <Text className="text-sm font-medium">{label}</Text>
    </Pressable>
  );
}
