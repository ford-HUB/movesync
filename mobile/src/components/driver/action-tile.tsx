import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Driver-home 2×2 tile: icon + label; the primary tile (Start Trip) is yellow-filled. */
export function ActionTile({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={cn(
        'aspect-[4/3] flex-1 items-center justify-center gap-2 rounded-2xl',
        primary ? 'bg-primary active:opacity-90' : 'border border-border bg-card active:bg-muted'
      )}>
      <Icon as={icon} size={32} className={primary ? 'text-primary-foreground' : 'text-foreground'} />
      <Text className={cn('text-base font-semibold', primary && 'text-primary-foreground')}>{label}</Text>
    </Pressable>
  );
}
