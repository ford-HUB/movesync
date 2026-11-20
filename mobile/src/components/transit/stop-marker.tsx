import { FootprintsIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { cn } from '@/lib/utils';
import type { LiveStop } from '@/types/transit';

const BOX_WIDTH = 220;

/**
 * Stop indicator: a pin whose glyphs say what stops there (bus, UV Express van, jeepney).
 * The rider's waiting area is the yellow one, labelled "Your stop". Anchored at its tip.
 */
export function StopMarker({
  stop,
  x,
  y,
  waiting,
  walkMin,
  onPress,
}: {
  stop: LiveStop;
  x: number;
  y: number;
  waiting: boolean;
  walkMin?: number;
  onPress: () => void;
}) {
  const served = stop.serves.map((t) => VEHICLE_TYPES[t].label).join(', ');
  const walkHint = walkMin ? `, walk ${walkMin} min and wait here` : '';
  return (
    <View
      pointerEvents="box-none"
      className="absolute items-center"
      style={{ left: x - BOX_WIDTH / 2, top: y - (waiting ? 62 : 40), width: BOX_WIDTH }}>
      {waiting && (
        <View className="mb-1 flex-row items-center gap-1 rounded-full bg-foreground px-2 py-0.5">
          <Text className="text-[11px] font-semibold text-background">Your stop · {stop.name}</Text>
          {!!walkMin && (
            <>
              <Icon as={FootprintsIcon} size={11} className="text-primary" />
              <Text className="text-[11px] font-semibold text-primary">{walkMin} min</Text>
            </>
          )}
        </View>
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${stop.name} stop for ${served}${waiting ? `, your waiting area${walkHint}` : '. Set as your waiting area'}`}
        hitSlop={8}
        className={cn(
          'h-7 flex-row items-center gap-0.5 rounded-full border-2 px-1.5 shadow-sm shadow-black/20',
          waiting ? 'border-primary-foreground bg-primary' : 'border-info bg-background'
        )}>
        {stop.serves.map((t) => (
          <Icon
            key={t}
            as={VEHICLE_TYPES[t].stopIcon}
            size={15}
            className={waiting ? 'text-primary-foreground' : 'text-info'}
          />
        ))}
      </Pressable>
      <View className={cn('h-2 w-0.5', waiting ? 'bg-primary-foreground' : 'bg-info')} />
      <View
        className={cn('size-2 rounded-full border border-background', waiting ? 'bg-primary-foreground' : 'bg-info')}
      />
    </View>
  );
}
