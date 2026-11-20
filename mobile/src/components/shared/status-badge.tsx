import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { OCCUPANCY_STATUS, TONE_CLASSES, type StatusTone } from '@/constants/status';
import { cn } from '@/lib/utils';
import type { OccupancyStatus } from '@/types/transit';

type StatusBadgeProps = { label: string; tone: StatusTone; dot?: boolean; className?: string };

/** Small pill: tint background + strong text, optional leading dot in the bright color. */
export function StatusBadge({ label, tone, dot, className }: StatusBadgeProps) {
  const t = TONE_CLASSES[tone];
  return (
    <View className={cn('flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1', t.tint, className)}>
      {dot && <View className={cn('size-1.5 rounded-full', t.dot)} />}
      <Text className={cn('text-xs font-semibold', t.text)}>{label}</Text>
    </View>
  );
}

export function OccupancyBadge({ status, className }: { status: OccupancyStatus; className?: string }) {
  const s = OCCUPANCY_STATUS[status];
  return <StatusBadge label={s.label} tone={s.tone} className={className} />;
}
