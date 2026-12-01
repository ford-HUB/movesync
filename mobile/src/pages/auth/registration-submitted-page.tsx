import { useAuth } from '@clerk/expo';
import { View } from 'react-native';

import { AuthWave } from '@/components/shared/auth-wave';
import { InfoCallout } from '@/components/shared/info-callout';
import { Screen } from '@/components/shared/screen';
import { SuccessHero } from '@/components/shared/success-hero';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { useRegistrationStore } from '@/store/registration-store';

export function RegistrationSubmittedPage() {
  const { userId } = useAuth();

  return (
    <Screen
      background={<AuthWave />}
      footer={
        <Button
          onPress={() => {
            useRegistrationStore.getState().reset();
            completeSignIn({ userId: userId ?? '', role: 'driver', method: 'email' });
          }}>
          <Text>View Registration Status</Text>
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
            You can check the review status anytime. We&apos;ll let you know if the administrator needs any
            corrections.
          </InfoCallout>
        </View>
      </View>
    </Screen>
  );
}
