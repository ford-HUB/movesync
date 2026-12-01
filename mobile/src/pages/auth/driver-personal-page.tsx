import { useAuth } from '@clerk/expo';
import { router } from 'expo-router';
import { AtSignIcon, HouseIcon, IdCardIcon, MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AuthScreen, AuthTitle } from '@/components/shared/auth-screen';
import { DateField } from '@/components/shared/date-field';
import { FormInput } from '@/components/shared/form-input';
import { LoadingState } from '@/components/shared/misc';
import { formatPhPhone } from '@/components/shared/phone-input';
import { SelectField } from '@/components/shared/select-field';
import { StepIndicator } from '@/components/shared/step-indicator';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDriverAccount, useSaveDriverProfile } from '@/hooks/use-driver-application';
import { useZodForm } from '@/hooks/use-zod-form';
import { fromIsoDate, fromPhE164 } from '@/lib/registration-format';
import { useRegistrationStore } from '@/store/registration-store';
import type { RegisteredUser } from '@/types/user';
import { driverPersonalSchema, LICENSE_TYPE_OPTIONS } from '@/validators/auth-schema';

export function DriverPersonalPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const resume = isLoaded && !!isSignedIn;
  const account = useDriverAccount(resume);

  if (!isLoaded || (resume && account.isPending)) {
    return (
      <AuthScreen>
        <LoadingState />
      </AuthScreen>
    );
  }
  return <DriverPersonalForm resume={resume} account={account.data ?? null} />;
}

function DriverPersonalForm({ resume, account }: { resume: boolean; account: RegisteredUser | null }) {
  const draft = useRegistrationStore((s) => s.driver);
  const saveProfile = useSaveDriverProfile();
  const form = useZodForm(driverPersonalSchema(resume), {
    fullName: draft.fullName ?? account?.fullName ?? '',
    username: draft.username ?? '',
    phone: draft.phone ?? fromPhE164(account?.phone),
    email: draft.email ?? account?.email ?? '',
    birthDate: draft.birthDate ?? fromIsoDate(account?.birthDate),
    address: draft.address ?? '',
    licenseNumber: draft.licenseNumber ?? '',
    licenseType: draft.licenseType ?? '',
    licenseExpiry: draft.licenseExpiry ?? '',
  });

  const next = form.handleSubmit((values) => {
    useRegistrationStore.getState().setDriver(values);
    if (!resume) return router.push(ROUTES.driverRegPassword);
    saveProfile.mutate(values, { onSuccess: () => router.push(ROUTES.driverRegDocuments) });
  });

  return (
    <AuthScreen
      footer={
        <>
          {!!saveProfile.error && (
            <Text className="text-center text-xs text-destructive-strong">{saveProfile.error.message}</Text>
          )}
          <Button onPress={next} disabled={saveProfile.isPending}>
            <Text>{saveProfile.isPending ? 'Saving…' : 'Next'}</Text>
          </Button>
        </>
      }>
      <View className="gap-6">
        <StepIndicator total={3} current={1} />
        <AuthTitle
          title={resume ? 'Finish Your Registration' : 'Create Driver Account'}
          subtitle="Step 1 of 3: Personal Information"
        />
        <View className="gap-3">
          <FormInput
            icon={UserRoundIcon}
            placeholder="Full Name"
            value={form.values.fullName}
            onChangeText={(v) => form.setValue('fullName', v)}
            error={form.errors.fullName}
            autoComplete="name"
          />
          {!resume && (
            <FormInput
              icon={AtSignIcon}
              placeholder="Username"
              value={form.values.username}
              onChangeText={(v) => form.setValue('username', v)}
              error={form.errors.username}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username-new"
            />
          )}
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
            editable={!resume}
          />
          <DateField
            value={form.values.birthDate}
            onChange={(v) => form.setValue('birthDate', v)}
            error={form.errors.birthDate}
          />
          <FormInput
            icon={HouseIcon}
            placeholder="Home Address"
            value={form.values.address}
            onChangeText={(v) => form.setValue('address', v)}
            error={form.errors.address}
            autoComplete="street-address"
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
          <DateField
            placeholder="License Expiration Date"
            value={form.values.licenseExpiry}
            onChange={(v) => form.setValue('licenseExpiry', v)}
            error={form.errors.licenseExpiry}
          />
        </View>
      </View>
    </AuthScreen>
  );
}
