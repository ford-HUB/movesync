import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthWave } from '@/components/shared/auth-wave';
import { InfoCallout } from '@/components/shared/info-callout';
import { Screen } from '@/components/shared/screen';
import { SuccessHero } from '@/components/shared/success-hero';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useRegistrationStore } from '@/store/registration-store';

/** Registration Submitted! (driver board, registration row). */
export function RegistrationSubmittedPage() {
  return (
    <Screen
      background={<AuthWave />}
      footer={
        <Button
          onPress={() => {
            useRegistrationStore.getState().reset();
            router.replace(ROUTES.login);
          }}>
          <Text>Back to Login</Text>
        </Button>
      }>
      <View className="flex-1 items-center justify-center gap-4 pt-10">
        <SuccessHero />
        <Text variant="h1">Registration{'\n'}Submitted!</Text>
        <Text variant="muted" className="text-center text-base leading-6">
          Your driver and vehicle registration{'\n'}has been sent for verification.
        </Text>
        <View className="mt-4 w-full">
          <InfoCallout>
            You&apos;ll receive a notification once your registration is approved by the
            administrator.
          </InfoCallout>
        </View>
      </View>
    </Screen>
  );
}
