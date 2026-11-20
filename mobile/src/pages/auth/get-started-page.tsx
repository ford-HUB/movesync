import { CarFrontIcon, UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoleOptionCard } from '@/components/auth/role-option-card';
import { BrandLogo } from '@/components/shared/brand-logo';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROLE_OPTIONS } from '@/constants/onboarding';
import { useAuthStore } from '@/store/auth-store';
import type { UserRole } from '@/types/user';

const ROLE_ICONS = { commuter: UsersIcon, driver: CarFrontIcon } as const;

/**
 * "Let's get started!" role pick (onboarding board, last screen of row 1). Continue marks
 * onboarding as done; the (auth) layout's guard then sends the user to the Entry screen.
 */
export function GetStartedPage() {
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<UserRole | null>(null);
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 16 }}>
      <View className="w-full max-w-md flex-1 self-center px-6">
        {/* Entering animations live on Animated.View (style only); classes go on the inner View. */}
        <Animated.View entering={FadeInDown.duration(500)}>
          <View className="items-center gap-3">
            <BrandLogo size={120} />
            <Text variant="h1">Let&apos;s get started!</Text>
            <Text variant="muted" className="text-center text-base leading-6">
              Create an account or sign in to start{'\n'}using MoveSync.
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(500)}>
          <View role="radiogroup" className="mt-8 gap-4">
            {ROLE_OPTIONS.map((option) => (
              <RoleOptionCard
                key={option.role}
                icon={ROLE_ICONS[option.role]}
                title={option.title}
                description={option.description}
                selected={role === option.role}
                onPress={() => setRole(option.role)}
              />
            ))}
          </View>
        </Animated.View>

        <View className="flex-1" />

        <Button disabled={!role} onPress={() => role && completeOnboarding(role)}>
          <Text>Continue</Text>
        </Button>
      </View>
    </View>
  );
}
