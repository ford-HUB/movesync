import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { cn } from '@/lib/utils';

/** "──── or continue with ────" */
export function DividerText({ children }: { children: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-px flex-1 bg-border" />
      <Text variant="muted">{children}</Text>
      <View className="h-px flex-1 bg-border" />
    </View>
  );
}

/** Section title with an optional text-link action at the right. */
export function SectionHeader({
  title,
  action,
  onAction,
  className,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <View className={cn('flex-row items-center justify-between', className)}>
      <Text variant="h3">{title}</Text>
      {!!action && (
        <Pressable onPress={onAction} accessibilityRole="link" hitSlop={8}>
          <Text className="text-sm font-semibold text-primary-strong">{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Inline text link (yellow on white fails contrast, so it uses primary-strong). */
export function TextLink({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  return (
    <Text
      role="link"
      onPress={onPress}
      suppressHighlighting
      className="text-sm font-semibold text-primary-strong">
      {children}
    </Text>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 items-center justify-center gap-3 py-16" accessibilityLabel={label}>
      <ActivityIndicator color={colors.primary} />
      <Text variant="muted">{label}</Text>
    </View>
  );
}

/** White rounded card, 1px border, 16px padding. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={cn('rounded-2xl border border-border bg-card p-4', className)}>{children}</View>;
}
