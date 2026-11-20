import { ChevronRightIcon, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type RoleOptionCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
};

/** List card with chevron; selected = yellow border + yellow tint (radio-card pattern). */
export function RoleOptionCard({ icon, title, description, selected, onPress }: RoleOptionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      role="radio"
      aria-checked={selected}
      accessibilityLabel={`${title}. ${description}`}
      className={cn(
        'flex-row items-center gap-4 rounded-2xl border bg-card p-4 active:bg-accent',
        selected ? 'border-primary bg-accent' : 'border-border'
      )}>
      <View className="size-12 items-center justify-center">
        <Icon as={icon} size={32} className="text-primary" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold">{title}</Text>
        <Text variant="muted" className="leading-5">
          {description}
        </Text>
      </View>
      <Icon as={ChevronRightIcon} size={20} className="text-muted-foreground" />
    </Pressable>
  );
}
