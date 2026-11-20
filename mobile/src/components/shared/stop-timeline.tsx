import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type TimelineStop = { id: string; name: string; meta?: string };

/**
 * Vertical stop timeline: current stop = filled blue dot with halo, upcoming = hollow,
 * terminal = filled. Stop name at the left, ETA at the right.
 */
export function StopTimeline({ stops, currentIndex = 0 }: { stops: TimelineStop[]; currentIndex?: number }) {
  return (
    <View>
      {stops.map((stop, i) => {
        const isCurrent = i === currentIndex;
        const isLast = i === stops.length - 1;
        return (
          <View key={stop.id} className="min-h-14 flex-row">
            <View className="w-8 items-center">
              <View className={cn('w-0.5 flex-1', i === 0 ? 'bg-transparent' : 'bg-info')} />
              {isCurrent ? (
                <View className="size-6 items-center justify-center rounded-full bg-info-tint">
                  <View className="size-4 rounded-full border-2 border-background bg-info" />
                </View>
              ) : (
                <View
                  className={cn(
                    'size-4 rounded-full border-2 border-info',
                    isLast ? 'bg-info' : 'bg-background'
                  )}
                />
              )}
              <View className={cn('w-0.5 flex-1', isLast ? 'bg-transparent' : 'bg-info')} />
            </View>
            <View className="flex-1 flex-row items-center justify-between pl-3">
              <Text className={cn('text-base', isCurrent && 'font-semibold')}>{stop.name}</Text>
              {!!stop.meta && <Text variant="muted">{stop.meta}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}
