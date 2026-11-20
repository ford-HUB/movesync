import { ChevronRightIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { OccupancyBadge } from '@/components/shared/status-badge';
import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { OCCUPANCY_STATUS } from '@/constants/status';
import { cn } from '@/lib/utils';
import type { Vehicle } from '@/types/transit';

type VehicleListItemProps = {
  vehicle: Vehicle;
  /** compact = Home "Near You"; result = search card with distance + badge; card = floating map card. */
  variant?: 'compact' | 'result' | 'card';
  onPress?: () => void;
  last?: boolean;
};

export function VehicleListItem({ vehicle: v, variant = 'compact', onPress, last }: VehicleListItemProps) {
  const label = `${v.name}, ${v.routeName}, ${v.etaMin} minutes away, ${OCCUPANCY_STATUS[v.occupancy].label}`;

  if (variant === 'compact') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={cn('flex-row items-center gap-3 py-3 active:bg-muted', !last && 'border-b border-border')}>
        <VehicleAvatar type={v.type} />
        <View className="flex-1">
          <Text className="text-base font-semibold">
            {v.name} <Text variant="muted">• {v.etaMin} min</Text>
          </Text>
          <Text variant="muted">{v.routeName}</Text>
        </View>
        <OccupancyBadge status={v.occupancy} />
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn(
        'flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3 active:bg-muted',
        variant === 'card' && 'shadow-lg shadow-black/10'
      )}>
      <VehicleAvatar type={v.type} size={variant === 'card' ? 'lg' : 'md'} />
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold">{v.name}</Text>
        <Text variant="muted" className="text-xs">
          {v.routeName}
        </Text>
        <Text variant="muted" className="text-xs">
          {v.etaMin} min • {v.distanceKm} km
        </Text>
      </View>
      <OccupancyBadge status={v.occupancy} />
      {variant === 'card' && <Icon as={ChevronRightIcon} size={20} className="text-muted-foreground" />}
    </Pressable>
  );
}
