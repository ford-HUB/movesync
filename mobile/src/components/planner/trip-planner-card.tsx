import { ArrowUpDownIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { TripEndpointMarker } from '@/components/planner/trip-endpoint-marker';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type TripPlannerCardProps = {
  from: string;
  to?: string;
  onPressFrom: () => void;
  onPressTo: () => void;
  onSwap: () => void;
  className?: string;
};

/** "From → To" fields with a swap button, like a maps directions box. */
export function TripPlannerCard({ from, to, onPressFrom, onPressTo, onSwap, className }: TripPlannerCardProps) {
  return (
    <View
      className={cn(
        'flex-row items-center gap-2 rounded-2xl border border-border bg-card py-1 pl-4 pr-2 shadow-sm shadow-black/5',
        className
      )}>
      <View className="flex-1">
        <View className="absolute bottom-7 left-[9px] top-7 w-0.5 bg-border" />
        <EndpointField label="From" value={from} marker="origin" onPress={onPressFrom} />
        <View className="ml-9 h-px bg-border" />
        <EndpointField
          label="To"
          value={to}
          placeholder="Where are you going?"
          marker="destination"
          onPress={onPressTo}
        />
      </View>
      <Pressable
        onPress={onSwap}
        disabled={!to}
        accessibilityRole="button"
        accessibilityLabel="Swap starting point and destination"
        className={cn(
          'size-11 items-center justify-center rounded-full border border-border bg-background active:bg-muted',
          !to && 'opacity-40'
        )}>
        <Icon as={ArrowUpDownIcon} size={20} />
      </Pressable>
    </View>
  );
}

function EndpointField({
  label,
  value,
  placeholder,
  marker,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  marker: 'origin' | 'destination';
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder}. Tap to change.`}
      className="min-h-14 flex-row items-center gap-4 active:opacity-70">
      <TripEndpointMarker kind={marker} />
      <View className="flex-1">
        <Text className="text-xs text-muted-foreground">{label}</Text>
        <Text numberOfLines={1} className={cn('text-base font-semibold', !value && 'text-muted-foreground')}>
          {value ?? placeholder}
        </Text>
      </View>
    </Pressable>
  );
}
