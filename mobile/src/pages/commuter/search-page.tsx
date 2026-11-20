import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/shared/back-button';
import { FilterChips } from '@/components/shared/filter-chips';
import { LoadingState } from '@/components/shared/misc';
import { VehicleListItem } from '@/components/transit/vehicle-list-item';
import { Icon } from '@/components/ui/icon';
import { BareInput } from '@/components/shared/bare-input';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { useVehicleSearch } from '@/hooks/use-transit';
import type { VehicleType } from '@/types/transit';

type TypeFilter = VehicleType | 'all';
const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'bus', label: 'Bus' },
  { value: 'jeepney', label: 'Jeepney' },
  { value: 'uv_express', label: 'UV Express' },
];

/** Search / Filter (commuter board #2). */
export function CommuterSearchPage() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string; type?: TypeFilter; routeId?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [type, setType] = useState<TypeFilter>(params.type ?? 'all');
  const [sort, setSort] = useState<'nearest' | 'eta'>('nearest');
  const { data, isLoading } = useVehicleSearch({ query, type, routeId: params.routeId, sort });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-md gap-3 self-center px-5 pb-2 pt-2">
        <View className="flex-row items-center gap-1">
          <BackButton fallbackHref={ROUTES.commuterHome} />
          <View className="h-12 flex-1 flex-row items-center gap-3 rounded-xl border border-input px-4">
            <Icon as={SearchIcon} size={20} className="text-muted-foreground" />
            <BareInput
              value={query}
              onChangeText={setQuery}
              autoFocus={!params.routeId}
              placeholder="Search route, vehicle or destination…"
              accessibilityLabel="Search"
              returnKeyType="search"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} accessibilityLabel="Clear search" hitSlop={10}>
                <Icon as={XIcon} size={18} className="text-muted-foreground" />
              </Pressable>
            )}
          </View>
        </View>
        <FilterChips options={TYPE_FILTERS} value={type} onChange={setType} />
        <View className="flex-row items-center justify-between">
          <Text variant="muted">Sort by</Text>
          <Pressable
            onPress={() => setSort((s) => (s === 'nearest' ? 'eta' : 'nearest'))}
            accessibilityRole="button"
            accessibilityLabel={`Sort by ${sort === 'nearest' ? 'Nearest' : 'Soonest ETA'}. Tap to change.`}
            className="h-9 flex-row items-center gap-1 rounded-lg border border-border px-3">
            <Text className="text-sm font-medium">{sort === 'nearest' ? 'Nearest' : 'Soonest ETA'}</Text>
            <Icon as={ChevronDownIcon} size={16} className="text-muted-foreground" />
          </Pressable>
        </View>
      </View>

      {isLoading && !data ? (
        <LoadingState />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(v) => v.id}
          contentContainerClassName="w-full max-w-md self-center gap-3 px-5 pb-8 pt-2"
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text variant="muted" className="py-12 text-center">
              No vehicles match “{query}”.
            </Text>
          }
          renderItem={({ item }) => (
            <VehicleListItem vehicle={item} variant="result" onPress={() => router.push(routeTo.vehicle(item.id))} />
          )}
        />
      )}
    </View>
  );
}
