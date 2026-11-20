import { Pressable, View } from 'react-native';

import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { Text } from '@/components/ui/text';
import { OCCUPANCY_STATUS, TONE_CLASSES } from '@/constants/status';
import { cn } from '@/lib/utils';
import type { Vehicle } from '@/types/transit';

const HIT_SIZE = 48;

/**
 * Tap target for a moving vehicle. 3D models are drawn by the GL layer, so `flat` adds the
 * round avatar only for types without a model (jeepneys). Every vehicle gets a status ring;
 * vehicles predicted to reach the rider's stop get an ETA chip.
 */
export function LiveVehicleMarker({
  vehicle,
  x,
  y,
  flat,
  etaMin,
  onPress,
}: {
  vehicle: Vehicle;
  x: number;
  y: number;
  flat: boolean;
  etaMin?: number;
  onPress: () => void;
}) {
  const status = OCCUPANCY_STATUS[vehicle.occupancy];
  const eta = etaMin !== undefined ? `, reaches your stop in ${etaMin} minutes` : '';
  return (
    <View
      pointerEvents="box-none"
      className="absolute items-center justify-center"
      style={{ left: x - HIT_SIZE / 2, top: y - HIT_SIZE / 2, width: HIT_SIZE, height: HIT_SIZE }}>
      {etaMin !== undefined && (
        <View pointerEvents="none" className="absolute -left-6 -right-6 -top-8 items-center">
          <View className="flex-row items-center gap-1 rounded-full bg-background px-2 py-0.5 shadow-sm shadow-black/20">
            <View className={cn('size-1.5 rounded-full', TONE_CLASSES[status.tone].dot)} />
            <Text numberOfLines={1} className="text-[11px] font-bold">
              {etaMin} min
            </Text>
          </View>
        </View>
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${vehicle.name}, ${vehicle.routeName}, ${status.label}${eta}`}
        className="size-12 items-center justify-center rounded-full">
        {flat && <VehicleAvatar type={vehicle.type} size="sm" ringTone={status.tone} />}
      </Pressable>
    </View>
  );
}
