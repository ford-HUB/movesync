import { router } from 'expo-router';
import { CarFrontIcon, UsersIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { RadioCard } from '@/components/shared/radio-card';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';
import { useRegistrationStore } from '@/store/registration-store';
import type { UserRole } from '@/types/user';

/** Create an Account — choose Commuter or Driver (onboarding board, row 2). */
export function CreateAccountPage() {
  const preferred = useAuthStore((s) => s.preferredRole);
  const setPreferredRole = useAuthStore((s) => s.setPreferredRole);
  const [role, setRole] = useState<UserRole>(preferred ?? 'commuter');

  const next = () => {
    setPreferredRole(role);
    useRegistrationStore.getState().reset();
    router.push(role === 'driver' ? ROUTES.driverPersonal : ROUTES.commuterPersonal);
  };

  return (
    <AuthScreen
      footer={
        <Button onPress={next}>
          <Text>Continue</Text>
        </Button>
      }>
      <View className="gap-6 pt-6">
        <AuthTitle title="Create an Account" subtitle={'Choose the account type that\nfits you.'} />
        <View role="radiogroup" className="gap-4">
          <RadioCard
            icon={UsersIcon}
            title="Commuter Account"
            description="Ride, track, and plan your commute with real-time information."
            selected={role === 'commuter'}
            onPress={() => setRole('commuter')}
          />
          <RadioCard
            icon={CarFrontIcon}
            title="Driver Account"
            description="Register as a driver, submit your documents, and manage trips."
            selected={role === 'driver'}
            onPress={() => setRole('driver')}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
