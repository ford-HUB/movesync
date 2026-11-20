import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type KeyValueRowProps = {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  last?: boolean;
};

/** Muted label (optional icon) at the left, semibold value at the right, divider below. */
export function KeyValueRow({ label, value, icon, last }: KeyValueRowProps) {
  return (
    <View className={cn('min-h-12 flex-row items-center gap-3 py-3', !last && 'border-b border-border')}>
      {icon && <Icon as={icon} size={18} className="text-muted-foreground" />}
      <Text variant="muted" className="flex-1 text-sm">
        {label}
      </Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text className="text-right text-sm font-semibold">{value}</Text>
      ) : (
        value
      )}
    </View>
  );
}
