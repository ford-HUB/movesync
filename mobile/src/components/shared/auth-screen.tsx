import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AuthWave } from '@/components/shared/auth-wave';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Text } from '@/components/ui/text';

type AuthScreenProps = {
  children: ReactNode;
  footer?: ReactNode;
  showBack?: boolean;
  backHref?: Href;
  onBack?: () => void;
};

/** Auth / registration layout: yellow wave header, ← back, content, pinned primary action. */
export function AuthScreen({ children, footer, showBack = true, backHref, onBack }: AuthScreenProps) {
  return (
    <Screen
      background={<AuthWave />}
      header={<ScreenHeader showBack={showBack} backHref={backHref} onBack={onBack} />}
      footer={footer}
      className="bg-background">
      {children}
    </Screen>
  );
}

/** Bold centered title + muted subtitle used on every auth screen. */
export function AuthTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <View className="items-center gap-2">
      <Text variant="h1">{title}</Text>
      {!!subtitle && (
        <Text variant="muted" className="text-center text-base leading-6">
          {subtitle}
        </Text>
      )}
    </View>
  );
}
