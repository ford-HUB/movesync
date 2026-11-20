import { useState } from 'react';
import { View } from 'react-native';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { OccupancyOption } from '@/components/driver/occupancy-option';
import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { OCCUPANCY_ORDER } from '@/constants/status';
import type { DriverVehicle } from '@/types/driver';
import type { OccupancyStatus } from '@/types/transit';

/** Update Occupancy sheet (driver board #11). */
export function UpdateOccupancySheet({
  open,
  vehicle,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  vehicle: DriverVehicle;
  current: OccupancyStatus;
  onClose: () => void;
  onSave: (status: OccupancyStatus) => void;
}) {
  const [choice, setChoice] = useState<OccupancyStatus>(current);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Update Occupancy"
      footer={
        <Button onPress={() => onSave(choice)}>
          <Text>Save Update</Text>
        </Button>
      }>
      <View className="gap-3 pb-2">
        <DriverVehicleCard
          vehicle={vehicle}
          subtitle={`Capacity: ${vehicle.capacity} seats`}
          className="border-0 bg-transparent px-0"
        />
        <View role="radiogroup" className="gap-3">
          {OCCUPANCY_ORDER.map((s) => (
            <OccupancyOption key={s} status={s} selected={choice === s} onPress={() => setChoice(s)} />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}
