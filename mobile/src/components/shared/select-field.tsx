import { CheckIcon, ChevronDownIcon, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type SelectFieldProps = {
  icon?: LucideIcon;
  placeholder: string;
  value?: string;
  options: string[];
  onChange: (value: string) => void;
  error?: string;
};

/** Select styled like an input (chevron at the right); options open in a bottom sheet. */
export function SelectField({ icon, placeholder, value, options, onChange, error }: SelectFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-1.5">
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value ? `${placeholder}: ${value}` : placeholder}
        className={cn(
          'h-12 flex-row items-center gap-3 rounded-xl border bg-background px-4 active:bg-muted',
          error ? 'border-destructive' : 'border-input'
        )}>
        {icon && <Icon as={icon} size={20} className="text-muted-foreground" />}
        <Text className={cn('flex-1 text-base', !value && 'text-muted-foreground')} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Icon as={ChevronDownIcon} size={20} className="text-muted-foreground" />
      </Pressable>
      {!!error && <Text className="px-1 text-xs text-destructive-strong">{error}</Text>}

      <BottomSheet open={open} onClose={() => setOpen(false)} title={placeholder}>
        <View className="gap-2 pb-2">
          {options.map((option) => {
            const selected = option === value;
            return (
              <Pressable
                key={option}
                role="radio"
                aria-checked={selected}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={cn(
                  'h-12 flex-row items-center justify-between rounded-xl border px-4 active:bg-accent',
                  selected ? 'border-primary bg-accent' : 'border-border'
                )}>
                <Text className="text-base">{option}</Text>
                {selected && <Icon as={CheckIcon} size={20} className="text-primary-strong" />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}
