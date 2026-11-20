import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { SplashScene } from '@/components/auth/splash-scene';
import { BrandLogo } from '@/components/shared/brand-logo';
import { HOME_BY_ROLE, ROUTES } from '@/constants/routes';
import { useAuthStoreHydrated } from '@/hooks/use-auth-store-hydrated';
import { useAuthStore } from '@/store/auth-store';

const HOLD_MS = 1500;

/**
 * Static splash (onboarding board, screen 1): logo over the city skyline and road, held
 * briefly, then onboarding on the first launch or the Entry screen afterwards.
 */
export function SplashPage() {
  const hydrated = useAuthStoreHydrated();
  const [holdDone, setHoldDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHoldDone(true), HOLD_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!holdDone || !hydrated) return;
    const { hasCompletedOnboarding, session } = useAuthStore.getState();
    if (session) router.replace(HOME_BY_ROLE[session.role]);
    else router.replace(hasCompletedOnboarding ? ROUTES.entry : ROUTES.welcome);
  }, [holdDone, hydrated]);

  return (
    <View className="flex-1 overflow-hidden bg-background">
      <SplashScene />
      <View className="flex-1 items-center justify-center pb-40">
        <BrandLogo size={200} />
      </View>
    </View>
  );
}
