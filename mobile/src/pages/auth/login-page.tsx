import { router } from 'expo-router';
import { LockIcon, MailIcon, PhoneIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { FormInput } from '@/components/shared/form-input';
import { DividerText, TextLink } from '@/components/shared/misc';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useEmailSignIn, useGoogleSignIn } from '@/hooks/use-auth';
import { useZodForm } from '@/hooks/use-zod-form';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { useAuthStore } from '@/store/auth-store';
import { loginSchema } from '@/validators/auth-schema';

/** Login (onboarding board, row 2 / driver board). Mock auth until Clerk is wired up. */
export function LoginPage() {
  const role = useAuthStore((s) => s.preferredRole ?? 'commuter');
  const form = useZodForm(loginSchema, { email: '', password: '' });
  const emailSignIn = useEmailSignIn();
  const googleSignIn = useGoogleSignIn();

  const submit = form.handleSubmit(({ email, password }) =>
    emailSignIn.mutate(
      { email, password, role },
      { onSuccess: (r) => completeSignIn(r) }
    )
  );

  return (
    <AuthScreen backHref={ROUTES.entry}>
      <View className="gap-6 pt-6">
        <AuthTitle title="Login" subtitle={'Welcome back! Sign in to continue\nusing MoveSync.'} />

        <View className="gap-3">
          <FormInput
            icon={MailIcon}
            placeholder="Email"
            value={form.values.email}
            onChangeText={(v) => form.setValue('email', v)}
            error={form.errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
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
        </View>

        <Button onPress={submit} disabled={emailSignIn.isPending}>
          <Text>{emailSignIn.isPending ? 'Signing in…' : 'Sign In'}</Text>
        </Button>

        <DividerText>or continue with</DividerText>

        <View className="gap-3">
          {/* Google "G" mark isn't in the assets yet; Clerk's Google button will bring it. */}
          <Button
            variant="outline"
            disabled={googleSignIn.isPending}
            onPress={() =>
              googleSignIn.mutate(role, { onSuccess: (r) => completeSignIn(r) })
            }>
            <Text className="font-bold text-info">G</Text>
            <Text>Continue with Google</Text>
          </Button>
          <Button variant="outline" onPress={() => router.push(ROUTES.phoneSignIn)}>
            <Icon as={PhoneIcon} size={18} />
            <Text>Sign in with Phone Number</Text>
          </Button>
        </View>

        <View className="flex-row items-center justify-center gap-1 pb-2">
          <Text variant="muted">Don&apos;t have an account?</Text>
          <TextLink onPress={() => router.push(ROUTES.createAccount)}>Sign Up</TextLink>
        </View>
      </View>
    </AuthScreen>
  );
}
