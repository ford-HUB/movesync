import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type FilterChipsProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Mobile filter pills: selected = dark filled, unselected = white outline. */
export function FilterChips<T extends string>({ options, value, onChange }: FilterChipsProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={selected}
            onPress={() => onChange(o.value)}
            className={cn(
              'h-9 justify-center rounded-full border px-4',
              selected ? 'border-foreground bg-foreground' : 'border-border bg-background active:bg-muted'
            )}>
            <Text className={cn('text-sm font-medium', selected ? 'text-background' : 'text-foreground')}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
