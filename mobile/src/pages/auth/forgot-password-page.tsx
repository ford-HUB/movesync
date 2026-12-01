import { router } from 'expo-router';
import { LockIcon, MailIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { InfoCallout } from '@/components/shared/info-callout';
import { OtpInput } from '@/components/shared/otp-input';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useCompletePasswordReset, usePasswordReset } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { forgotPasswordSchema, newPasswordSchema } from '@/validators/auth-schema';

export function ForgotPasswordPage() {
  const form = useZodForm(forgotPasswordSchema, { email: '' });
  const passwordForm = useZodForm(newPasswordSchema, { password: '', confirmPassword: '' });
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [done, setDone] = useState(false);
  const request = usePasswordReset();
  const { complete, resend } = useCompletePasswordReset();
  const codeSent = request.isSuccess;

  const submitNewPassword = passwordForm.handleSubmit(({ password }) => {
    if (code.length !== 6) return setCodeError('Enter the 6-digit code');
    setCodeError(undefined);
    complete.mutate({ code, password }, { onSuccess: () => setDone(true) });
  });

  const footer = done ? (
    <Button onPress={() => router.replace(ROUTES.login)}>
      <Text>Back to Login</Text>
    </Button>
  ) : codeSent ? (
    <>
      {complete.error ? <Text className="text-center text-xs text-destructive-strong">{complete.error.message}</Text> : null}
      <Button disabled={complete.isPending} onPress={submitNewPassword}>
        <Text>{complete.isPending ? 'Saving…' : 'Reset Password'}</Text>
      </Button>
    </>
  ) : (
    <>
      {request.error ? <Text className="text-center text-xs text-destructive-strong">{request.error.message}</Text> : null}
      <Button disabled={request.isPending} onPress={form.handleSubmit(({ email }) => request.mutate(email))}>
        <Text>{request.isPending ? 'Sending…' : 'Send Reset Code'}</Text>
      </Button>
    </>
  );

  return (
    <AuthScreen footer={footer}>
      <View className="gap-6 pt-6">
        <AuthTitle
          title={done ? 'Password Updated' : 'Forgot Password?'}
          subtitle={
            done
              ? 'Sign in with your new password.'
              : codeSent
                ? `Enter the 6-digit code we sent to ${form.values.email}, then choose a new password.`
                : "Enter the email you used to sign up and we'll send you a code to reset your password."
          }
        />
        {done ? (
          <InfoCallout title="All set">Your password was changed and other devices were signed out.</InfoCallout>
        ) : codeSent ? (
          <View className="gap-4">
            <OtpInput value={code} onChange={setCode} error={codeError} />
            <Pressable
              accessibilityRole="button"
              disabled={resend.isPending}
              onPress={() => resend.mutate()}
              className="self-center py-2">
              <Text className="text-sm font-semibold text-primary-strong">
                {resend.isPending ? 'Sending…' : resend.isSuccess ? 'Code sent again' : 'Resend code'}
              </Text>
            </Pressable>
            <FormInput
              icon={LockIcon}
              placeholder="New Password"
              value={passwordForm.values.password}
              onChangeText={(v) => passwordForm.setValue('password', v)}
              error={passwordForm.errors.password}
              secureToggle
              autoCapitalize="none"
            />
            <FormInput
              icon={LockIcon}
              placeholder="Confirm New Password"
              value={passwordForm.values.confirmPassword}
              onChangeText={(v) => passwordForm.setValue('confirmPassword', v)}
              error={passwordForm.errors.confirmPassword}
              secureToggle
              autoCapitalize="none"
            />
          </View>
        ) : (
          <FormInput
            icon={MailIcon}
            placeholder="Email"
            value={form.values.email}
            onChangeText={(v) => form.setValue('email', v)}
            error={form.errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        )}
      </View>
    </AuthScreen>
  );
}
