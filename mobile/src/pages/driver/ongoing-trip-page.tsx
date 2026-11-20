import { router } from 'expo-router';
import { LayersIcon, LocateFixedIcon, MapPinIcon, SignalIcon, UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { UpdateOccupancySheet } from '@/components/driver/update-occupancy-sheet';
import { BackButton } from '@/components/shared/back-button';
import { LoadingState } from '@/components/shared/misc';
import { StaticMap } from '@/components/shared/static-map';
import { MapFab } from '@/components/transit/map-fab';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { OCCUPANCY_STATUS, TONE_CLASSES } from '@/constants/status';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useTransitRoute } from '@/hooks/use-transit';
import { cn } from '@/lib/utils';
import { useTripStore } from '@/store/trip-store';

/** Ongoing Trip (driver board #10) + Update Occupancy sheet (#11). */
export function OngoingTripPage() {
  const insets = useSafeAreaInsets();
  const { data: vehicle } = useDriverVehicle();
  const { data: route } = useTransitRoute(vehicle?.routeId);
  const trip = useTripStore((s) => s.activeTrip);
  const updateOccupancy = useTripStore((s) => s.updateOccupancy);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!trip) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background p-6">
        <Text variant="muted">No trip in progress.</Text>
        <Button onPress={() => router.replace(ROUTES.driverStartTrip)}>
          <Text>Start Trip</Text>
        </Button>
      </View>
    );
  }
  if (!vehicle || !route) return <LoadingState />;

  const stops = route.stops.map((s) => s.coord);
  // Mock position: between the first two stops of the assigned route.
  const here = {
    lat: (stops[0]!.lat + stops[1]!.lat) / 2,
    lng: (stops[0]!.lng + stops[1]!.lng) / 2,
  };
  const occ = OCCUPANCY_STATUS[trip.occupancy];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-md flex-row items-center self-center px-3">
        <BackButton fallbackHref={ROUTES.driverHome} />
        <View className="flex-1 items-center">
          <View className="flex-row items-center gap-1.5 rounded-full bg-success-solid px-3 py-1">
            <View className="size-2 rounded-full bg-white" />
            <Text className="text-sm font-semibold text-white">On Duty</Text>
          </View>
        </View>
        <View className="w-11" />
      </View>

      <ScrollView contentContainerClassName="w-full max-w-md self-center gap-3 px-5 pb-4">
        <Text variant="h2">Ongoing Trip</Text>
        <DriverVehicleCard vehicle={vehicle} subtitle={vehicle.assignedRoute} />

        <StaticMap
          className="h-72 rounded-2xl border border-border"
          fitTo={[...stops, here]}
          accessibilityLabel="Live trip map"
          paths={[{ id: 'assigned', coords: stops, color: 'primary' }]}
          markers={[
            { id: 'start', kind: 'stop', coord: stops[0]! },
            { id: 'end', kind: 'pin', coord: stops[stops.length - 1]!, label: route.destination },
            { id: 'me', kind: 'user', coord: here },
            {
              id: 'vehicle',
              kind: 'vehicle',
              coord: { lat: here.lat + 0.0012, lng: here.lng - 0.0016 },
              vehicleType: vehicle.type,
              ringTone: 'success',
              label: vehicle.name,
            },
          ]}>
          <View className="absolute right-3 top-3 gap-2">
            <MapFab icon={LocateFixedIcon} label="Recenter" />
            <MapFab icon={LayersIcon} label="Map layers" />
          </View>
        </StaticMap>

        <View className="flex-row rounded-2xl border border-border p-4">
          <View className="flex-1 flex-row items-center gap-3 border-r border-border">
            <Icon as={MapPinIcon} size={22} className="text-success" />
            <View>
              <Text className="text-sm font-semibold">GPS</Text>
              <Text className="text-xs font-semibold text-success-strong">Connected</Text>
            </View>
          </View>
          <View className="flex-1 flex-row items-center gap-3 pl-4">
            <Icon as={SignalIcon} size={22} className="text-success" />
            <View>
              <Text className="text-sm font-semibold">Network</Text>
              <Text className="text-xs font-semibold text-success-strong">Good</Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-3 rounded-2xl border border-border p-4">
          <Icon as={UsersIcon} size={26} className="text-primary" />
          <View className="flex-1">
            <Text className="text-sm font-semibold">Occupancy</Text>
            <View className="flex-row items-center gap-1.5">
              <View className={cn('size-2 rounded-full', TONE_CLASSES[occ.tone].dot)} />
              <Text className={cn('text-sm font-semibold', TONE_CLASSES[occ.tone].text)}>{occ.label}</Text>
              <Text variant="muted">
                ({trip.occupancyCount} / {vehicle.capacity})
              </Text>
            </View>
          </View>
          <Button variant="outlinePrimary" size="sm" onPress={() => setSheetOpen(true)}>
            <Text>Update</Text>
          </Button>
        </View>
      </ScrollView>

      <View className="w-full max-w-md self-center px-5 pt-2" style={{ paddingBottom: insets.bottom + 16 }}>
        <Button variant="outlineDestructive" onPress={() => router.push(ROUTES.driverEndTrip)}>
          <Text>End Trip</Text>
        </Button>
      </View>

      <UpdateOccupancySheet
        key={String(sheetOpen)}
        open={sheetOpen}
        vehicle={vehicle}
        current={trip.occupancy}
        onClose={() => setSheetOpen(false)}
        onSave={(status) => {
          updateOccupancy(status, vehicle.capacity);
          setSheetOpen(false);
        }}
      />
    </View>
  );
}
