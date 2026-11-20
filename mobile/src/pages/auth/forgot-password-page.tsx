import { router } from 'expo-router';
import { MailIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { InfoCallout } from '@/components/shared/info-callout';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { usePasswordReset } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { forgotPasswordSchema } from '@/validators/auth-schema';

/** Forgot password — not on the boards; composed from the auth patterns. */
export function ForgotPasswordPage() {
  const form = useZodForm(forgotPasswordSchema, { email: '' });
  const reset = usePasswordReset();

  return (
    <AuthScreen
      footer={
        reset.isSuccess ? (
          <Button onPress={() => router.replace(ROUTES.login)}>
            <Text>Back to Login</Text>
          </Button>
        ) : (
          <Button
            disabled={reset.isPending}
            onPress={form.handleSubmit(({ email }) => reset.mutate(email))}>
            <Text>{reset.isPending ? 'Sending…' : 'Send Reset Link'}</Text>
          </Button>
        )
      }>
      <View className="gap-6 pt-6">
        <AuthTitle
          title="Forgot Password?"
          subtitle="Enter the email you used to sign up and we'll send you a link to reset your password."
        />
        <FormInput
          icon={MailIcon}
          placeholder="Email"
          value={form.values.email}
          onChangeText={(v) => form.setValue('email', v)}
          error={form.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!reset.isSuccess}
        />
        {reset.isSuccess && (
          <InfoCallout title="Check your email">
            We sent a reset link to {form.values.email}. It expires in 30 minutes.
          </InfoCallout>
        )}
      </View>
    </AuthScreen>
  );
}
