import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type PlaceRowProps = {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  onPress: () => void;
  /** info = the rider's GPS location (blue, like the map dot). */
  tone?: 'default' | 'info';
  last?: boolean;
};

export function PlaceRow({ icon, title, subtitle, onPress, tone = 'default', last }: PlaceRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      className={cn('min-h-16 flex-row items-center gap-3 py-2.5 active:bg-muted', !last && 'border-b border-border')}>
      <View
        className={cn(
          'size-10 items-center justify-center rounded-full',
          tone === 'info' ? 'bg-info-tint' : 'bg-muted'
        )}>
        <Icon as={icon} size={20} className={tone === 'info' ? 'text-info' : 'text-foreground'} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-medium" numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="muted" className="text-xs" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
    </Pressable>
  );
}
