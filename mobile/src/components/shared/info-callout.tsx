import { InfoIcon, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type InfoCalloutProps = { title?: string; children: ReactNode; icon?: LucideIcon };

/** Yellow-tint callout with an ⓘ icon, optional bold title and muted body. */
export function InfoCallout({ title, children, icon = InfoIcon }: InfoCalloutProps) {
  return (
    <View className="flex-row gap-3 rounded-xl bg-accent p-4">
      <Icon as={icon} size={22} className="text-primary" />
      <View className="flex-1 gap-1">
        {!!title && <Text className="text-sm font-semibold">{title}</Text>}
        <Text className="text-sm leading-5 text-muted-foreground">{children}</Text>
      </View>
    </View>
  );
}
