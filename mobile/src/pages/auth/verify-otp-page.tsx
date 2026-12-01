import { router } from 'expo-router';
import { ShieldCheckIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { OtpInput } from '@/components/shared/otp-input';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDeviceCodeVerification } from '@/hooks/use-auth';
import { useCommuterSignUp } from '@/hooks/use-commuter-sign-up';
import { useCountdown } from '@/hooks/use-countdown';
import { useDriverSignUp } from '@/hooks/use-driver-application';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { useAuthStore } from '@/store/auth-store';
import { useRegistrationStore } from '@/store/registration-store';
import { otpSchema } from '@/validators/auth-schema';

type VerifyOtpPageProps = {
  purpose: 'register' | 'driver-register' | 'device';
};

type CodeHandlers = { onError: (e: Error) => void };

export function VerifyOtpPage({ purpose }: VerifyOtpPageProps) {
  const isDriver = purpose === 'driver-register';
  const draft = useRegistrationStore((s) => (isDriver ? s.driver : s.commuter));
  const role = useAuthStore((s) => s.preferredRole ?? 'commuter');

  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const countdown = useCountdown(60);
  const commuterSignUp = useCommuterSignUp();
  const driverSignUp = useDriverSignUp();
  const device = useDeviceCodeVerification();
  const busy = commuterSignUp.verify.isPending || driverSignUp.verify.isPending || device.verify.isPending;

  const deviceEmail = device.identifier?.includes('@') ? device.identifier : 'the email on your account';
  const destination = purpose === 'device' ? deviceEmail : (draft.email ?? '');

  const handlers: CodeHandlers = { onError: (e) => setError(e.message) };

  const verify = () => {
    const parsed = otpSchema.safeParse({ code });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    if (isDriver) {
      return driverSignUp.verify.mutate(
        { code, draft: useRegistrationStore.getState().driver },
        { ...handlers, onSuccess: () => router.replace(ROUTES.driverRegDocuments) }
      );
    }
    if (purpose === 'register') {
      return commuterSignUp.verify.mutate(
        { code, draft: useRegistrationStore.getState().commuter },
        { ...handlers, onSuccess: () => router.replace(ROUTES.accountCreated) }
      );
    }
    device.verify.mutate(code, {
      ...handlers,
      onSuccess: (account) => completeSignIn({ ...account, method: 'email', preferredRole: role }),
    });
  };

  const resend = () => {
    const onSuccess = countdown.restart;
    if (isDriver) return driverSignUp.resendCode.mutate(undefined, { ...handlers, onSuccess });
    if (purpose === 'register') return commuterSignUp.resendCode.mutate(undefined, { ...handlers, onSuccess });
    device.resend.mutate(undefined, { ...handlers, onSuccess });
  };

  return (
    <AuthScreen
      footer={
        <Button onPress={verify} disabled={busy}>
          <Text>{busy ? 'Verifying…' : 'Verify'}</Text>
        </Button>
      }>
      <View className="gap-6 pt-2">
        {purpose !== 'device' && <StepIndicator total={3} current={isDriver ? 1 : 3} />}
        <View className="items-center">
          <View className="size-28 items-center justify-center rounded-full bg-accent">
            <Icon as={ShieldCheckIcon} size={64} strokeWidth={2.25} className="text-primary" />
          </View>
        </View>
        <AuthTitle
          title={purpose === 'device' ? 'Verify This Device' : 'Enter OTP'}
          subtitle={
            <>
              Enter the 6-digit code we sent to{'\n'}
              <Text className="font-semibold text-foreground">{destination}.</Text>
            </>
          }
        />
        <OtpInput
          value={code}
          onChange={(v) => {
            setCode(v);
            setError(undefined);
          }}
          error={error}
        />
        <View className="flex-row items-center justify-center gap-1">
          <Text variant="muted">Didn&apos;t receive the code?</Text>
          <Pressable
            disabled={countdown.left > 0}
            onPress={resend}
            accessibilityRole="button"
            hitSlop={8}>
            <Text
              className={
                countdown.left > 0
                  ? 'text-sm font-semibold text-muted-foreground'
                  : 'text-sm font-semibold text-primary-strong'
              }>
              {countdown.left > 0 ? `Resend (${countdown.label})` : 'Resend'}
            </Text>
          </Pressable>
        </View>
      </View>
    </AuthScreen>
  );
}
