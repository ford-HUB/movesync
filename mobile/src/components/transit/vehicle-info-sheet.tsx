import { router } from 'expo-router';
import { ClockIcon, CompassIcon, MapPinIcon, RouteIcon, UsersIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { InfoRow } from '@/components/shared/info-row';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useTransitRoute } from '@/hooks/use-transit';
import type { Vehicle } from '@/types/transit';

/** Vehicle Information bottom sheet (commuter board #4). */
export function VehicleInfoSheet({
  vehicle,
  onClose,
  etaLabel,
}: {
  vehicle: Vehicle | null;
  onClose: () => void;
  /** Overrides "n min", e.g. when the vehicle won't pass the rider's stop. */
  etaLabel?: string;
}) {
  const { data: route } = useTransitRoute(vehicle?.routeId);

  return (
    <BottomSheet
      open={!!vehicle}
      onClose={onClose}
      closeSide="left"
      footer={
        vehicle && (
          <Button
            onPress={() => {
              onClose();
              router.push(routeTo.vehicleRoute(vehicle.id));
            }}>
            <Text>View Route</Text>
          </Button>
        )
      }>
      {vehicle && (
        <View className="gap-2">
          <VehicleIllustration type={vehicle.type} className="h-36 self-center" />
          <View className="flex-row items-center justify-between pb-1">
            <Text className="text-xl font-bold">{vehicle.name}</Text>
            <OccupancyBadge status={vehicle.occupancy} />
          </View>
          <InfoRow icon={RouteIcon} label="Route" value={vehicle.routeName} />
          <InfoRow icon={MapPinIcon} label="Current Location" value={vehicle.currentLocation} />
          <InfoRow icon={ClockIcon} label="ETA to Your Stop" value={etaLabel ?? `${vehicle.etaMin} min`} />
          <InfoRow
            icon={UsersIcon}
            label="Occupancy"
            value={`${OCCUPANCY_STATUS[vehicle.occupancy].label} (${vehicle.occupancyLevel}–5)`}
          />
          <InfoRow icon={CompassIcon} label="Direction" value={route?.direction ?? '—'} />
        </View>
      )}
    </BottomSheet>
  );
}
