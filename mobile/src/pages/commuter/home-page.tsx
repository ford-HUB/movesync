import { router } from 'expo-router';
import { BellIcon, NavigationIcon, SearchIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogoHorizontal } from '@/components/shared/brand-logo';
import { LoadingState, SectionHeader } from '@/components/shared/misc';
import { StaticMap } from '@/components/shared/static-map';
import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { VehicleInfoSheet } from '@/components/transit/vehicle-info-sheet';
import { VehicleListItem } from '@/components/transit/vehicle-list-item';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { useFleetSimulation } from '@/hooks/use-fleet-simulation';
import { useLiveFleet, useNearbyVehicles, useTransitRoute, useUserLocation } from '@/hooks/use-transit';
import { DEFAULT_WAITING_STOP_ID } from '@/mocks/live-fleet';
import { MOCK_USER_HEADING } from '@/mocks/routes';
import { useCommuterStore } from '@/store/commuter-store';
import type { Vehicle } from '@/types/transit';

export function CommuterHomePage() {
  const insets = useSafeAreaInsets();
  const { data: vehicles } = useNearbyVehicles();
  const { data: fleet } = useLiveFleet();
  const { passing, waitingStop } = useFleetSimulation(fleet, DEFAULT_WAITING_STOP_ID);
  const stopName = waitingStop?.name ?? 'your stop';
  const { data: me } = useUserLocation();
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const myRideId = useCommuterStore((s) => s.myRideVehicleId);
  const myRide = vehicles?.find((v) => v.id === myRideId);
  const { data: nearestRoute } = useTransitRoute(vehicles?.[0]?.routeId);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-md self-center gap-4 px-5 pb-6" showsVerticalScrollIndicator={false}>
        <View className="h-14 flex-row items-center justify-between">
          <BrandLogoHorizontal />
          <Pressable
            onPress={() => router.push(ROUTES.commuterNotifications)}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon as={BellIcon} size={24} />
            <View className="absolute right-2.5 top-2.5 size-2.5 rounded-full border-2 border-background bg-destructive" />
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push(ROUTES.commuterSearch)}
          accessibilityRole="search"
          className="h-12 flex-row items-center gap-3 rounded-xl border border-input bg-background px-4">
          <Icon as={SearchIcon} size={20} className="text-muted-foreground" />
          <Text variant="muted" className="text-base">
            Search route, vehicle or destination…
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.navigate(ROUTES.commuterMap)}
          accessibilityRole="button"
          accessibilityLabel="Open map"
          className="active:opacity-90">
          <StaticMap
            className="h-64 rounded-2xl border border-border"
            center={me}
            zoom={15.8}
            mapStyle="light"
            pitch={60}
            accessibilityLabel="3D map of vehicles near you"
            paths={nearestRoute ? [{ id: 'r', coords: nearestRoute.stops.map((s) => s.coord) }] : []}
            markers={[
              ...(vehicles ?? []).map((v) => ({
                id: v.id,
                kind: 'vehicle' as const,
                coord: v.coord,
                vehicleType: v.type,
                label: v.name,
              })),
              ...(me ? [{ id: 'me', kind: 'user' as const, coord: me, heading: MOCK_USER_HEADING }] : []),
            ]}
          />
        </Pressable>

        {myRide && (
          <Pressable
            onPress={() => router.push(routeTo.tracking(myRide.id))}
            accessibilityRole="button"
            className="flex-row items-center gap-3 rounded-2xl bg-accent p-4 active:opacity-80">
            <VehicleAvatar type={myRide.type} />
            <View className="flex-1">
              <Text variant="muted" className="text-xs">
                My Ride
              </Text>
              <Text className="text-base font-semibold">
                {myRide.name} • ETA {myRide.etaMin} min
              </Text>
            </View>
            <Icon as={NavigationIcon} size={20} className="text-primary-strong" />
          </Pressable>
        )}

        <View className="rounded-2xl border border-border bg-card px-4 pt-3">
          <SectionHeader
            title="Near You"
            action="Nearby stops"
            onAction={() => router.push(ROUTES.commuterNearbyStops)}
          />
          <Text variant="muted" className="-mt-1 pb-1 text-xs">
            {fleet ? `${passing.length} predicted to pass ${stopName}` : `Predicting vehicles that pass ${stopName}`}
          </Text>
          {!fleet ? (
            <LoadingState label="Finding vehicles near you…" />
          ) : passing.length === 0 ? (
            <Text variant="muted" className="py-6 text-center">
              {`Nothing is heading to ${stopName} right now.`}
            </Text>
          ) : (
            passing.map(({ vehicle: v }, i, arr) => (
              <VehicleListItem key={v.id} vehicle={v} last={i === arr.length - 1} onPress={() => setSelected(v)} />
            ))
          )}
        </View>
      </ScrollView>

      <VehicleInfoSheet vehicle={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

