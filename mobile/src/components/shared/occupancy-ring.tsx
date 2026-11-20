import { UsersIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type { OccupancyStatus } from '@/types/transit';

const ICON_CLASS: Record<OccupancyStatus, string> = {
  available: 'text-success',
  nearly_full: 'text-warning',
  full: 'text-destructive',
};

/** Large status ring with a people icon, status label and "level / scale" inside. */
export function OccupancyRing({
  status,
  level,
  scale = 5,
  size = 180,
}: {
  status: OccupancyStatus;
  level: number;
  scale?: number;
  size?: number;
}) {
  const colors = useThemeColors();
  const stroke = { available: colors.success, nearly_full: colors.warning, full: colors.destructive }[status];
  const r = size / 2 - 10;
  const meta = OCCUPANCY_STATUS[status];

  return (
    <View
      className="items-center justify-center"
      style={{ width: size, height: size }}
      accessibilityLabel={`Occupancy ${meta.label}, ${level} of ${scale}`}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={stroke} strokeWidth={14} fill="none" />
      </Svg>
      <Icon as={UsersIcon} size={34} className={ICON_CLASS[status]} />
      <Text className="mt-1 text-xl font-bold">{meta.label}</Text>
      <Text className="text-lg font-semibold">
        {level} / {scale}
      </Text>
    </View>
  );
}
