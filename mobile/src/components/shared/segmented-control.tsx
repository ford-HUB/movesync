import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type SegmentedControlProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Equal segments; selected = yellow tint + yellow border. */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View role="tablist" className="flex-row gap-2">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="tab"
            aria-selected={selected}
            onPress={() => onChange(o.value)}
            className={cn(
              'h-11 flex-1 items-center justify-center rounded-xl border',
              selected ? 'border-primary bg-accent' : 'border-border bg-background active:bg-muted'
            )}>
            <Text className={cn('text-sm', selected ? 'font-semibold' : 'text-muted-foreground')}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
