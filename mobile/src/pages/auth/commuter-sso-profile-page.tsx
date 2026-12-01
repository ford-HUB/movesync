import { useClerk, useSignUp } from '@clerk/expo';
import { useLocalSearchParams } from 'expo-router';
import { AtSignIcon, CircleUserIcon, UserRoundIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { DateField } from '@/components/shared/date-field';
import { FormInput } from '@/components/shared/form-input';
import { SelectField } from '@/components/shared/select-field';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useCompleteSsoSignUp } from '@/hooks/use-commuter-sign-up';
import { useZodForm } from '@/hooks/use-zod-form';
import { completeSignIn } from '@/pages/auth/sign-in-redirect';
import { commuterSsoProfileSchema, GENDER_OPTIONS } from '@/validators/auth-schema';

export function CommuterSsoProfilePage() {
  const { method } = useLocalSearchParams<{ method?: string }>();
  const clerk = useClerk();
  const { signUp } = useSignUp();
  const complete = useCompleteSsoSignUp();

  const [needsUsername] = useState(() => !clerk.session && signUp.missingFields.includes('username'));
  const ssoName = [signUp.firstName, signUp.lastName].filter(Boolean).join(' ') || clerk.user?.fullName || '';

  const form = useZodForm(commuterSsoProfileSchema(needsUsername), {
    username: '',
    fullName: ssoName,
    birthDate: '',
    gender: '',
  });

  const submit = form.handleSubmit(({ username, ...draft }) =>
    complete.mutate(
      { username, draft },
      {
        onSuccess: (user) =>
          completeSignIn({ userId: user.id, role: 'commuter', method: method === 'facebook' ? 'facebook' : 'google' }),
      }
    )
  );

  return (
    <AuthScreen
      backHref={ROUTES.login}
      footer={
        <Button onPress={submit} disabled={complete.isPending}>
          <Text>{complete.isPending ? 'Creating account…' : 'Finish'}</Text>
        </Button>
      }>
      <View className="gap-6">
        <AuthTitle title="Almost There!" subtitle="Finish setting up your commuter account." />
        <View className="gap-3">
          {needsUsername && (
            <FormInput
              icon={AtSignIcon}
              placeholder="Username"
              value={form.values.username}
              onChangeText={(v) => form.setValue('username', v)}
              error={form.errors.username}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username-new"
              textContentType="username"
            />
          )}
          <FormInput
            icon={UserRoundIcon}
            placeholder="Full Name"
            value={form.values.fullName}
            onChangeText={(v) => form.setValue('fullName', v)}
            error={form.errors.fullName}
            autoComplete="name"
            textContentType="name"
          />
          <DateField
            value={form.values.birthDate}
            onChange={(v) => form.setValue('birthDate', v)}
            error={form.errors.birthDate}
          />
          <SelectField
            icon={CircleUserIcon}
            placeholder="Gender"
            options={GENDER_OPTIONS}
            value={form.values.gender}
            onChange={(v) => form.setValue('gender', v)}
            error={form.errors.gender}
          />
          {!!complete.error && <Text className="text-xs text-destructive-strong">{complete.error.message}</Text>}
        </View>
      </View>
    </AuthScreen>
  );
}
