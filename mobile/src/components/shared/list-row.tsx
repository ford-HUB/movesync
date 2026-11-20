import { ChevronRightIcon, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type ListRowProps = {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  className?: string;
  onPress?: () => void;
  right?: ReactNode;
  destructive?: boolean;
  variant?: 'card' | 'plain';
};

export function ListRow({
  icon,
  title,
  subtitle,
  subtitleClassName,
  className,
  onPress,
  right,
  destructive,
  variant = 'plain',
}: ListRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      className={cn(
        'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-muted',
        variant === 'card' ? 'rounded-xl border border-border bg-card' : 'border-b border-border',
        className
      )}>
      <Icon
        as={icon}
        size={20}
        className={destructive ? 'text-destructive-strong' : 'text-foreground'}
      />
      <View className="flex-1">
        <Text className={cn('text-base', destructive && 'font-semibold text-destructive-strong')}>
          {title}
        </Text>
        {!!subtitle && (
          <Text className={cn('text-xs text-muted-foreground', subtitleClassName)}>{subtitle}</Text>
        )}
      </View>
      {right ??
        (onPress && !destructive && (
          <Icon as={ChevronRightIcon} size={20} className="text-muted-foreground" />
        ))}
    </Pressable>
  );
}
