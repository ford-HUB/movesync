import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/shared/back-button';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type ScreenHeaderProps = {
  title?: string;
  subtitle?: string;
  /** inline = ← + title on one row (in-app); large = ← row, then a big centered title. */
  variant?: 'inline' | 'large';
  showBack?: boolean;
  backHref?: Href;
  onBack?: () => void;
  right?: ReactNode;
  /** Header sits over the screen top (adds the status-bar inset). */
  safeTop?: boolean;
  children?: ReactNode;
};

export function ScreenHeader({
  title,
  subtitle,
  variant = 'inline',
  showBack = true,
  backHref,
  onBack,
  right,
  safeTop = true,
  children,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className="w-full max-w-md self-center" style={{ paddingTop: safeTop ? insets.top : 0 }}>
      <View className="min-h-14 flex-row items-center gap-1 px-3">
        {showBack ? <BackButton fallbackHref={backHref} onPress={onBack} /> : <View className="w-3" />}
        {variant === 'inline' && !!title && (
          <Text role="heading" className="flex-1 text-lg font-semibold" numberOfLines={1}>
            {title}
          </Text>
        )}
        {variant === 'large' && <View className="flex-1" />}
        {right}
      </View>
      {variant === 'large' && (!!title || !!subtitle) && (
        <View className={cn('items-center gap-1 px-6 pb-2')}>
          {!!title && <Text variant="h1">{title}</Text>}
          {!!subtitle && (
            <Text variant="muted" className="text-center text-base">
              {subtitle}
            </Text>
          )}
        </View>
      )}
      {children}
    </View>
  );
}
