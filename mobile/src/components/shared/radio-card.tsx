import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type RadioCardProps = {
  icon?: LucideIcon;
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
};

/** Icon (yellow), title, muted description, radio at the right. Selected = yellow border + tint. */
export function RadioCard({ icon, title, description, selected, onPress }: RadioCardProps) {
  return (
    <Pressable
      onPress={onPress}
      role="radio"
      aria-checked={selected}
      accessibilityLabel={`${title}. ${description}`}
      className={cn(
        'gap-2 rounded-2xl border p-4 active:bg-accent',
        selected ? 'border-primary bg-accent' : 'border-border bg-card'
      )}>
      <View className="flex-row items-start justify-between">
        {icon ? <Icon as={icon} size={32} className="text-primary" /> : <View />}
        <RadioDot selected={selected} />
      </View>
      <Text className="text-base font-semibold">{title}</Text>
      <Text variant="muted" className="leading-5">
        {description}
      </Text>
    </Pressable>
  );
}

export function RadioDot({ selected, className }: { selected: boolean; className?: string }) {
  return (
    <View
      className={cn(
        'size-6 items-center justify-center rounded-full border-2 bg-background',
        selected ? 'border-primary' : 'border-input',
        className
      )}>
      {selected && <View className="size-3 rounded-full bg-primary" />}
    </View>
  );
}
