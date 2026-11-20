import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function FormSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <View className={cn('gap-4', className)}>
      <Text accessibilityRole="header" className="px-1 text-sm font-semibold text-muted-foreground">
        {title}
      </Text>
      {children}
    </View>
  );
}
