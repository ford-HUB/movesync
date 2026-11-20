import { router } from 'expo-router';
import { IdCardIcon, MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react-native';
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
import { driverPersonalSchema, LICENSE_TYPE_OPTIONS } from '@/validators/auth-schema';

/** Create Driver Account — step 1 of 3: Personal Information (driver board). */
export function DriverPersonalPage() {
  const draft = useRegistrationStore((s) => s.driver);
  const form = useZodForm(driverPersonalSchema, {
    fullName: draft.fullName ?? '',
    phone: draft.phone ?? '',
    email: draft.email ?? '',
    birthDate: draft.birthDate ?? '',
    licenseNumber: draft.licenseNumber ?? '',
    licenseType: draft.licenseType ?? '',
  });

  const next = form.handleSubmit((values) => {
    useRegistrationStore.getState().setDriver(values);
    router.push(ROUTES.driverRegDocuments);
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
        <AuthTitle title="Create Driver Account" subtitle="Step 1 of 3: Personal Information" />
        <View className="gap-3">
          <FormInput
            icon={UserRoundIcon}
            placeholder="Full Name"
            value={form.values.fullName}
            onChangeText={(v) => form.setValue('fullName', v)}
            error={form.errors.fullName}
            autoComplete="name"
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
          <FormInput
            icon={MailIcon}
            placeholder="Email Address"
            value={form.values.email}
            onChangeText={(v) => form.setValue('email', v)}
            error={form.errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <DateField
            value={form.values.birthDate}
            onChange={(v) => form.setValue('birthDate', v)}
            error={form.errors.birthDate}
          />
          <FormInput
            icon={IdCardIcon}
            placeholder="Driver's License Number"
            value={form.values.licenseNumber}
            onChangeText={(v) => form.setValue('licenseNumber', v.toUpperCase())}
            error={form.errors.licenseNumber}
            autoCapitalize="characters"
            maxLength={13}
          />
          <SelectField
            icon={IdCardIcon}
            placeholder="License Type"
            options={LICENSE_TYPE_OPTIONS}
            value={form.values.licenseType}
            onChange={(v) => form.setValue('licenseType', v)}
            error={form.errors.licenseType}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
