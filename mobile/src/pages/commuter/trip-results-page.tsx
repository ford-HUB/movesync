import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { TripMap, TripMapLegend } from '@/components/planner/trip-map';
import { TripOptionCard } from '@/components/planner/trip-option-card';
import { TripPlannerCard } from '@/components/planner/trip-planner-card';
import { FilterChips } from '@/components/shared/filter-chips';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { ROUTES, routeTo } from '@/constants/routes';
import { useResolvedEndpoint, useTripPlan } from '@/hooks/use-transit';
import { tripScore } from '@/lib/trip';
import { useTripPlanStore } from '@/store/trip-plan-store';
import type { TripOption } from '@/types/transit';

type SortKey = 'best' | 'fastest' | 'cheapest' | 'walk';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'best', label: 'Best' },
  { value: 'fastest', label: 'Fastest' },
  { value: 'cheapest', label: 'Cheapest' },
  { value: 'walk', label: 'Less walking' },
];

const COMPARE: Record<SortKey, (a: TripOption, b: TripOption) => number> = {
  best: (a, b) => tripScore(a) - tripScore(b),
  fastest: (a, b) => a.totalMin - b.totalMin,
  cheapest: (a, b) => a.fare - b.fare || a.totalMin - b.totalMin,
  walk: (a, b) => a.walkMin - b.walkMin || a.totalMin - b.totalMin,
};

/** One label per card so the reason to pick it is obvious. */
function tagFor(option: TripOption, all: TripOption[]) {
  const best = [...all].sort(COMPARE.best)[0];
  if (option === best) return 'Recommended';
  if (option === [...all].sort(COMPARE.fastest)[0]) return 'Fastest';
  if (option === [...all].sort(COMPARE.cheapest)[0]) return 'Cheapest';
  if (option === [...all].sort(COMPARE.walk)[0]) return 'Least walking';
  return undefined;
}

/** Trip options for the planned From → To. */
export function TripResultsPage() {
  const { from, to, swap, addRecent } = useTripPlanStore();
  const fromPlace = useResolvedEndpoint(from);
  const toPlace = useResolvedEndpoint(to);
  const { data: options, isLoading } = useTripPlan(fromPlace, toPlace);
  const [sort, setSort] = useState<SortKey>('best');
  const sorted = options ? [...options].sort(COMPARE[sort]) : [];
  const top = sorted[0];

  useEffect(() => {
    if (to) addRecent({ from, to });
  }, [from, to, addRecent]);

  return (
    <Screen
      header={<ScreenHeader title="Trip options" backHref={ROUTES.commuterRoutes} />}
      contentClassName="px-5">
      <View className="gap-4 pt-1">
        <TripPlannerCard
          from={fromPlace?.name ?? '…'}
          to={toPlace?.name}
          onPressFrom={() => router.push(routeTo.planPlace('from'))}
          onPressTo={() => router.push(routeTo.planPlace('to'))}
          onSwap={swap}
        />

        {!toPlace ? (
          <EmptyState
            title="Where are you going?"
            body="Choose a destination to see which rides can take you there."
            action="Choose destination"
          />
        ) : isLoading || !fromPlace ? (
          <LoadingState label={`Finding rides to ${toPlace.name}…`} />
        ) : sorted.length === 0 ? (
          <EmptyState
            title="No rides found yet"
            body={`No jeepney, bus or UV Express route we track passes near both ${fromPlace.name} and ${toPlace.name}. Try a nearby landmark, or drop a pin closer to a main road.`}
            action="Change destination"
          />
        ) : (
          <>
            <Pressable
              onPress={() => top && router.push(routeTo.planTrip(top.id))}
              accessibilityRole="button"
              accessibilityLabel="Open the first trip option">
              <TripMap from={fromPlace} to={toPlace} option={top} className="h-48 rounded-2xl border border-border">
                <View className="absolute bottom-2 left-2">
                  <TripMapLegend />
                </View>
              </TripMap>
            </Pressable>

            {sorted.length > 1 && <FilterChips options={SORTS} value={sort} onChange={setSort} />}

            <Text variant="muted" className="text-xs">
              {sorted.length} {sorted.length === 1 ? 'way' : 'ways'} to get there · times and fares are estimates
            </Text>

            <View className="gap-3">
              {sorted.map((o) => (
                <TripOptionCard
                  key={o.id}
                  option={o}
                  tag={sorted.length > 1 ? tagFor(o, sorted) : undefined}
                  onPress={() => router.push(routeTo.planTrip(o.id))}
                />
              ))}
            </View>
          </>
        )}
      </View>
    </Screen>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action: string }) {
  return (
    <View className="items-center gap-3 py-6">
      <Image
        source={ILLUSTRATIONS.personLookingForApp}
        style={{ width: 160, height: 160 }}
        contentFit="contain"
        accessible={false}
      />
      <Text className="text-center text-lg font-semibold">{title}</Text>
      <Text variant="muted" className="text-center">
        {body}
      </Text>
      <Button variant="outline" className="mt-2 self-stretch" onPress={() => router.push(routeTo.planPlace('to'))}>
        <Text>{action}</Text>
      </Button>
    </View>
  );
}
