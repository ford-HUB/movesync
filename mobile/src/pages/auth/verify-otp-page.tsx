import { router, useLocalSearchParams } from 'expo-router';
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
import { useRegisterCommuter, useSendOtp, useVerifyOtp } from '@/hooks/use-auth';
import { useCountdown } from '@/hooks/use-countdown';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { useAuthStore } from '@/store/auth-store';
import { useRegistrationStore } from '@/store/registration-store';
import { otpSchema } from '@/validators/auth-schema';

type VerifyOtpPageProps = {
  /** login = phone sign-in; register = commuter sign-up step 3 of 3. */
  purpose: 'login' | 'register';
};

/** Enter OTP (onboarding board, row 2): 6 boxes, resend countdown, Verify pinned. */
export function VerifyOtpPage({ purpose }: VerifyOtpPageProps) {
  const params = useLocalSearchParams<{ phone?: string }>();
  const draftPhone = useRegistrationStore((s) => s.commuter.phone);
  const phone = params.phone ?? draftPhone ?? '';
  const role = useAuthStore((s) => s.preferredRole ?? 'commuter');

  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const countdown = useCountdown(60);
  const sendOtp = useSendOtp();
  const verifyOtp = useVerifyOtp();
  const registerCommuter = useRegisterCommuter();
  const busy = verifyOtp.isPending || registerCommuter.isPending;

  const verify = () => {
    const parsed = otpSchema.safeParse({ code });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    verifyOtp.mutate(
      { phone, code, role: purpose === 'register' ? 'commuter' : role },
      {
        onError: (e) => setError(e.message),
        onSuccess: (r) => {
          if (purpose === 'login') return completeSignIn(r);
          const draft = useRegistrationStore.getState().commuter;
          registerCommuter.mutate(
            { fullName: draft.fullName ?? '', email: draft.email ?? '' },
            { onSuccess: () => router.replace(ROUTES.accountCreated) }
          );
        },
      }
    );
  };

  return (
    <AuthScreen
      footer={
        <Button onPress={verify} disabled={busy}>
          <Text>{busy ? 'Verifying…' : 'Verify'}</Text>
        </Button>
      }>
      <View className="gap-6 pt-2">
        {purpose === 'register' && <StepIndicator total={3} current={3} />}
        {/* Shield illustration isn't provided yet — icon stand-in. */}
        <View className="items-center">
          <View className="size-28 items-center justify-center rounded-full bg-accent">
            <Icon as={ShieldCheckIcon} size={64} strokeWidth={2.25} className="text-primary" />
          </View>
        </View>
        <AuthTitle
          title="Enter OTP"
          subtitle={
            <>
              Enter the 6-digit code we sent to{'\n'}
              <Text className="font-semibold text-foreground">+63 {phone}.</Text>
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
            onPress={() => sendOtp.mutate(phone, { onSuccess: countdown.restart })}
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
