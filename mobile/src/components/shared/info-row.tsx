import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Icon + muted label over a semibold value (vehicle information sheet rows). */
export function InfoRow({
  icon,
  label,
  value,
  iconClassName = 'text-muted-foreground',
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  iconClassName?: string;
}) {
  return (
    <View className="flex-row items-start gap-3 py-2.5">
      <Icon as={icon} size={20} className={cn('mt-0.5', iconClassName)} />
      <View className="flex-1 gap-0.5">
        <Text variant="muted" className="text-xs">
          {label}
        </Text>
        {typeof value === 'string' ? <Text className="text-sm font-semibold">{value}</Text> : value}
      </View>
    </View>
  );
}
