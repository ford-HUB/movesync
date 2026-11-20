import { Pressable, View } from 'react-native';

import { CheckBadge } from '@/components/shared/check-badge';
import { Text } from '@/components/ui/text';
import { OCCUPANCY_STATUS, TONE_CLASSES } from '@/constants/status';
import { cn } from '@/lib/utils';
import type { OccupancyStatus } from '@/types/transit';

/** Occupancy radio card: status-colored ring; selected = status tint + check. */
export function OccupancyOption({
  status,
  selected,
  onPress,
}: {
  status: OccupancyStatus;
  selected: boolean;
  onPress: () => void;
}) {
  const meta = OCCUPANCY_STATUS[status];
  const tone = TONE_CLASSES[meta.tone];
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      onPress={onPress}
      accessibilityLabel={`${meta.label}. ${meta.description}`}
      className={cn(
        'flex-row items-center gap-3 rounded-2xl border p-4',
        selected ? cn(tone.tint, tone.border) : 'border-border bg-card active:bg-muted'
      )}>
      <View className={cn('size-6 items-center justify-center rounded-full border-[3px] bg-background', tone.border)}>
        {selected && <View className={cn('size-2.5 rounded-full', tone.dot)} />}
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold">{meta.label}</Text>
        <Text variant="muted">{meta.description}</Text>
      </View>
      {selected && <CheckBadge tone={meta.tone} />}
    </Pressable>
  );
}
