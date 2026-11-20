import { ChevronRightIcon, FootprintsIcon } from 'lucide-react-native';
import { Fragment } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { cn } from '@/lib/utils';
import type { TripLeg, VehicleType } from '@/types/transit';

/** Route code on the vehicle-type color, e.g. a yellow "04B" chip for a jeepney. */
export function RideChip({ type, code, className }: { type: VehicleType; code: string; className?: string }) {
  const t = VEHICLE_TYPES[type];
  return (
    <View
      accessibilityLabel={`${t.label} ${code}`}
      className={cn('flex-row items-center gap-1 rounded-md px-1.5 py-0.5', t.avatar, className)}>
      <Icon as={t.icon} size={14} className={t.glyph} />
      <Text className={cn('text-xs font-bold', t.glyph)}>{code}</Text>
    </View>
  );
}

/** 🚶4 › [04B] › 🚶2 — the trip at a glance. */
export function TripLegChips({ legs }: { legs: TripLeg[] }) {
  return (
    <View className="flex-row flex-wrap items-center gap-1">
      {legs.map((leg, i) => (
        <Fragment key={i}>
          {i > 0 && <Icon as={ChevronRightIcon} size={14} className="text-muted-foreground" />}
          {leg.kind === 'walk' ? (
            <View accessibilityLabel={`Walk ${leg.minutes} minutes`} className="flex-row items-center gap-0.5">
              <Icon as={FootprintsIcon} size={16} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{leg.minutes}</Text>
            </View>
          ) : (
            <RideChip type={leg.vehicleType} code={leg.routeCode} />
          )}
        </Fragment>
      ))}
    </View>
  );
}
