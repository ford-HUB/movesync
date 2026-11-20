import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { PhoneInput } from '@/components/shared/phone-input';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { routeTo } from '@/constants/routes';
import { useSendOtp } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { phoneSignInSchema } from '@/validators/auth-schema';

/** Sign in with Phone Number (onboarding board, row 2). */
export function PhoneSignInPage() {
  const form = useZodForm(phoneSignInSchema, { phone: '' });
  const sendOtp = useSendOtp();

  const submit = form.handleSubmit(({ phone }) =>
    sendOtp.mutate(phone, { onSuccess: () => router.push(routeTo.verifyOtp(phone)) })
  );

  return (
    <AuthScreen>
      <View className="gap-6 pt-2">
        <View className="h-40 items-center">
          <Image
            source={ILLUSTRATIONS.phoneMessage}
            style={{ width: 160, height: 160 }}
            contentFit="contain"
            accessible={false}
          />
        </View>
        <AuthTitle
          title={'Sign in with\nPhone Number'}
          subtitle={"We'll send a one-time password (OTP)\nto your mobile number."}
        />
        <PhoneInput
          value={form.values.phone}
          onChange={(v) => form.setValue('phone', v)}
          error={form.errors.phone}
        />
        <Button onPress={submit} disabled={sendOtp.isPending}>
          <Text>{sendOtp.isPending ? 'Sending…' : 'Send OTP'}</Text>
        </Button>
      </View>
    </AuthScreen>
  );
}
