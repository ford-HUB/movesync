import { Fragment } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Numbered circles joined by lines; done/current = yellow with a dark number. */
export function StepIndicator({ total, current }: { total: number; current: number }) {
  return (
    <View
      className="flex-row items-center justify-center py-2"
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const step = i + 1;
        const reached = step <= current;
        return (
          <Fragment key={step}>
            {i > 0 && <View className={cn('h-0.5 w-10', step <= current ? 'bg-primary' : 'bg-border')} />}
            <View
              className={cn(
                'size-8 items-center justify-center rounded-full',
                reached ? 'bg-primary' : 'border border-border bg-background'
              )}>
              <Text
                className={cn(
                  'text-sm font-semibold',
                  reached ? 'text-primary-foreground' : 'text-muted-foreground'
                )}>
                {step}
              </Text>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}
