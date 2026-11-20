import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { TONE_CLASSES, type StatusTone } from '@/constants/status';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { cn } from '@/lib/utils';
import type { VehicleType } from '@/types/transit';

const SIZES = { sm: { box: 'size-9', icon: 18 }, md: { box: 'size-11', icon: 22 }, lg: { box: 'size-14', icon: 28 } };

/** Round badge with a vehicle glyph (color = type). Optional status ring for map markers. */
export function VehicleAvatar({
  type,
  size = 'md',
  ringTone,
  className,
}: {
  type: VehicleType;
  size?: keyof typeof SIZES;
  ringTone?: StatusTone;
  className?: string;
}) {
  const t = VEHICLE_TYPES[type];
  const s = SIZES[size];
  const avatar = (
    <View className={cn('items-center justify-center rounded-full border-2 border-background', s.box, t.avatar, className)}>
      <Icon as={t.icon} size={s.icon} className={t.glyph} />
    </View>
  );
  if (!ringTone) return avatar;
  return (
    <View className={cn('items-center justify-center rounded-full border-[3px] p-0.5 bg-background', TONE_CLASSES[ringTone].border)}>
      {avatar}
    </View>
  );
}
