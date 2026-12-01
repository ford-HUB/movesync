import { useClerk } from '@clerk/expo';
import { router } from 'expo-router';
import { View } from 'react-native';

import { InfoCallout } from '@/components/shared/info-callout';
import { Screen } from '@/components/shared/screen';
import { SuccessHero } from '@/components/shared/success-hero';
import { AuthWave } from '@/components/shared/auth-wave';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useRegistrationStore } from '@/store/registration-store';

/** Account Created! (onboarding board, row 2). */
export function AccountCreatedPage() {
  const clerk = useClerk();

  return (
    <Screen
      background={<AuthWave />}
      footer={
        <Button
          onPress={async () => {
            useRegistrationStore.getState().reset();
            if (clerk.session) await clerk.signOut();
            router.replace(ROUTES.login);
          }}>
          <Text>Go to Login</Text>
        </Button>
      }>
      <View className="flex-1 items-center justify-center gap-4 pt-10">
        <SuccessHero />
        <Text variant="h1">Account Created!</Text>
        <Text variant="muted" className="text-center text-base leading-6">
          Your MoveSync account has been{'\n'}successfully created.
        </Text>
        <View className="mt-4 w-full">
          <InfoCallout title="For Driver Accounts">
            Your registration and documents will be reviewed by an administrator. You&apos;ll be
            notified once it&apos;s approved.
          </InfoCallout>
        </View>
      </View>
    </Screen>
  );
}
