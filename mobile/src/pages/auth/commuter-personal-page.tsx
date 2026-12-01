import { router } from 'expo-router';
import { AtSignIcon, CircleUserIcon, MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { DateField } from '@/components/shared/date-field';
import { FormInput } from '@/components/shared/form-input';
import { formatPhPhone } from '@/components/shared/phone-input';
import { SelectField } from '@/components/shared/select-field';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useZodForm } from '@/hooks/use-zod-form';
import { useRegistrationStore } from '@/store/registration-store';
import { commuterPersonalSchema, GENDER_OPTIONS } from '@/validators/auth-schema';

export function CommuterPersonalPage() {
  const draft = useRegistrationStore((s) => s.commuter);
  const form = useZodForm(commuterPersonalSchema, {
    fullName: draft.fullName ?? '',
    username: draft.username ?? '',
    email: draft.email ?? '',
    phone: draft.phone ?? '',
    birthDate: draft.birthDate ?? '',
    gender: draft.gender ?? '',
  });

  const next = form.handleSubmit((values) => {
    useRegistrationStore.getState().setCommuter(values);
    router.push(ROUTES.commuterPassword);
  });

  return (
    <AuthScreen
      footer={
        <Button onPress={next}>
          <Text>Next</Text>
        </Button>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={1} />
        <AuthTitle title="Create Commuter Account" subtitle="Tell us a bit about yourself." />
        <View className="gap-3">
          <FormInput
            icon={UserRoundIcon}
            placeholder="Full Name"
            value={form.values.fullName}
            onChangeText={(v) => form.setValue('fullName', v)}
            error={form.errors.fullName}
            autoComplete="name"
            textContentType="name"
          />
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
          <FormInput
            icon={MailIcon}
            placeholder="Email Address"
            value={form.values.email}
            onChangeText={(v) => form.setValue('email', v)}
            error={form.errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <FormInput
            icon={PhoneIcon}
            placeholder="Phone Number"
            value={form.values.phone}
            onChangeText={(v) => form.setValue('phone', formatPhPhone(v))}
            error={form.errors.phone}
            keyboardType="phone-pad"
            maxLength={12}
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
        </View>
      </View>
    </AuthScreen>
  );
}
