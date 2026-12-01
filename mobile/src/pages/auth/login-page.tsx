import { router } from 'expo-router';
import { AtSignIcon, LockIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { SsoButtons } from '@/components/auth/sso-buttons';
import { BrandLogoHorizontal } from '@/components/shared/brand-logo';
import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { DividerText, TextLink } from '@/components/shared/misc';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { usePasswordSignIn } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { useAuthStore } from '@/store/auth-store';
import { loginSchema } from '@/validators/auth-schema';

export function LoginPage() {
  const role = useAuthStore((s) => s.preferredRole ?? 'commuter');
  const form = useZodForm(loginSchema, { identifier: '', password: '' });
  const passwordSignIn = usePasswordSignIn();

  const submit = form.handleSubmit((values) =>
    passwordSignIn.mutate(values, {
      onSuccess: (outcome) => {
        if (outcome.kind === 'needs-device-code') return router.push(ROUTES.verifyDevice);
        completeSignIn({ userId: outcome.userId, role: outcome.role, method: 'email', preferredRole: role });
      },
    })
  );

  return (
    <AuthScreen backHref={ROUTES.entry}>
      <View className="gap-6 pt-2">
        <View className="items-center">
          <BrandLogoHorizontal height={52} />
        </View>
        <AuthTitle title="Login" subtitle={'Welcome back! Sign in to continue\nusing MoveSync.'} />

        <View className="gap-3">
          <FormInput
            icon={AtSignIcon}
            placeholder="Email or Username"
            value={form.values.identifier}
            onChangeText={(v) => form.setValue('identifier', v)}
            error={form.errors.identifier}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
          />
          <FormInput
            icon={LockIcon}
            placeholder="Password"
            secureToggle
            value={form.values.password}
            onChangeText={(v) => form.setValue('password', v)}
            error={form.errors.password}
            autoComplete="password"
            textContentType="password"
            onSubmitEditing={submit}
          />
          <View className="items-end">
            <TextLink onPress={() => router.push(ROUTES.forgotPassword)}>Forgot password?</TextLink>
          </View>
          {!!passwordSignIn.error && (
            <Text className="text-xs text-destructive-strong">{passwordSignIn.error.message}</Text>
          )}
        </View>

        <Button onPress={submit} disabled={passwordSignIn.isPending}>
          <Text>{passwordSignIn.isPending ? 'Signing in…' : 'Sign In'}</Text>
        </Button>

        <DividerText>or continue with</DividerText>
        <SsoButtons onSignedIn={({ userId, method }) => completeSignIn({ userId, role: 'commuter', method })} />

        <View className="flex-row items-center justify-center gap-1 pb-2">
          <Text variant="muted">Don&apos;t have an account?</Text>
          <TextLink onPress={() => router.push(ROUTES.createAccount)}>Sign Up</TextLink>
        </View>
      </View>
    </AuthScreen>
  );
}
