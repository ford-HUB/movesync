import { ChevronRightIcon, ClockIcon, FootprintsIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { TripLegChips } from '@/components/planner/trip-leg-chips';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatClockTime, formatDuration } from '@/lib/format';
import { minutesUntilDeparture, rideLegs, rideName } from '@/lib/trip';
import { cn } from '@/lib/utils';
import type { TripOption } from '@/types/transit';

type TripOptionCardProps = { option: TripOption; tag?: string; onPress: () => void; className?: string };

export function TripOptionCard({ option, tag, onPress, className }: TripOptionCardProps) {
  const first = rideLegs(option)[0];
  const transfers = option.transfers === 0 ? 'No transfer' : `${option.transfers} transfer`;
  const summary = first ? `${transfers} · ${option.walkMin} min walk` : `${option.walkMin} min walk`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${tag ? `${tag}. ` : ''}${formatDuration(option.totalMin)}, ₱${option.fare}, ${summary}`}
      className={cn('gap-3 rounded-2xl border border-border bg-card p-4 active:bg-muted', className)}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-1">
          {!!tag && (
            <View className="self-start rounded-full bg-accent px-2.5 py-0.5">
              <Text className="text-xs font-semibold">{tag}</Text>
            </View>
          )}
          <Text className="text-2xl font-bold">{formatDuration(option.totalMin)}</Text>
          <Text variant="muted" className="text-xs">
            Arrive {formatClockTime(option.totalMin)} · {summary}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-xl font-bold">{first ? `₱${option.fare}` : 'Free'}</Text>
          <Text variant="muted" className="text-xs">
            {first ? 'est. fare' : 'walk only'}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <TripLegChips legs={option.legs} />
        </View>
        <Icon as={ChevronRightIcon} size={18} className="text-muted-foreground" />
      </View>

      <View className="flex-row items-center gap-2 border-t border-border pt-3">
        {first ? (
          <>
            <Icon as={ClockIcon} size={16} className="text-muted-foreground" />
            <Text className="flex-1 text-sm" numberOfLines={2}>
              {first.nextVehicleName ? (
                <>
                  <Text className="text-sm font-semibold">{rideName(first.vehicleType, first.routeCode)}</Text> leaves{' '}
                  {first.stops[0].name} in{' '}
                  <Text className="text-sm font-semibold">{minutesUntilDeparture(option, first)} min</Text>
                </>
              ) : (
                <>
                  No live vehicle yet · about {first.waitMin} min wait at {first.stops[0].name}
                </>
              )}
            </Text>
            {first.nextOccupancy && <OccupancyBadge status={first.nextOccupancy} />}
          </>
        ) : (
          <>
            <Icon as={FootprintsIcon} size={16} className="text-muted-foreground" />
            <Text className="flex-1 text-sm">It&apos;s close enough to walk.</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}
