import { router, useLocalSearchParams } from 'expo-router';
import { CheckIcon, MapPinIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { LoadingState } from '@/components/shared/misc';
import { OccupancyRing } from '@/components/shared/occupancy-ring';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { routeTo } from '@/constants/routes';
import { OCCUPANCY_ORDER, OCCUPANCY_STATUS, TONE_CLASSES } from '@/constants/status';
import { useVehicle } from '@/hooks/use-transit';
import { cn } from '@/lib/utils';
import { useCommuterStore } from '@/store/commuter-store';

/** Vehicle Occupancy (commuter board #6) + Set as My Ride confirmation (#7). */
export function VehicleOccupancyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: v } = useVehicle(id);
  const setMyRide = useCommuterStore((s) => s.setMyRide);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Screen
      header={<ScreenHeader title={v?.name} />}
      footer={
        v && (
          <Button
            onPress={() => {
              setMyRide(v.id);
              setConfirmOpen(true);
            }}>
            <Text>Set as My Ride</Text>
          </Button>
        )
      }>
      {!v ? (
        <LoadingState />
      ) : (
        <View className="gap-6 pt-2">
          <View className="items-center">
            <OccupancyRing status={v.occupancy} level={v.occupancyLevel} />
          </View>
          <View className="rounded-2xl border border-border px-4">
            {OCCUPANCY_ORDER.map((status, i) => (
              <View
                key={status}
                className={cn('h-12 flex-row items-center gap-3', i < 2 && 'border-b border-border')}>
                <View className={cn('size-3.5 rounded-full', TONE_CLASSES[OCCUPANCY_STATUS[status].tone].dot)} />
                <Text className="flex-1 text-sm">{OCCUPANCY_STATUS[status].label}</Text>
                <Text variant="muted">{OCCUPANCY_STATUS[status].legend}</Text>
              </View>
            ))}
          </View>
          <View className="flex-row items-start gap-3 rounded-2xl border border-border p-4">
            <Icon as={MapPinIcon} size={20} className="text-muted-foreground" />
            <View>
              <Text className="text-sm font-semibold">Current Location</Text>
              <Text variant="muted">{v.currentLocation}</Text>
            </View>
          </View>
        </View>
      )}

      <BottomSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        closeSide="left"
        footer={
          <Button
            onPress={() => {
              setConfirmOpen(false);
              if (v) router.push(routeTo.tracking(v.id));
            }}>
            <Text>Done</Text>
          </Button>
        }>
        {v && (
          <View className="items-center gap-3 pb-4">
            <View className="size-14 items-center justify-center rounded-full bg-success">
              <Icon as={CheckIcon} size={30} strokeWidth={3} className="text-white" />
            </View>
            <VehicleIllustration type={v.type} className="h-36" />
            <Text className="text-2xl font-bold">Set as My Ride</Text>
            <Text variant="muted" className="text-center text-base leading-6">
              You&apos;ll receive real-time updates and{'\n'}alerts for this vehicle.
            </Text>
          </View>
        )}
      </BottomSheet>
    </Screen>
  );
}
