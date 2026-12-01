import { router } from 'expo-router';
import { MailIcon, UserRoundIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AvatarPickerSheet } from '@/components/profile/avatar-picker-sheet';
import { EditableAvatar } from '@/components/profile/editable-avatar';
import { CheckBadge } from '@/components/shared/check-badge';
import { DateField } from '@/components/shared/date-field';
import { FormInput } from '@/components/shared/form-input';
import { FormSection } from '@/components/shared/form-section';
import { LoadingState } from '@/components/shared/misc';
import { PhoneInput } from '@/components/shared/phone-input';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useAvatarEditor } from '@/hooks/use-avatar';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { useZodForm } from '@/hooks/use-zod-form';
import type { ProfileUpdate, UserProfile } from '@/types/user';
import { editProfileSchema } from '@/validators/account-schema';

export function EditProfilePage() {
  const { data: profile } = useProfile();
  if (!profile) {
    return (
      <Screen header={<ScreenHeader title="Edit Profile" />} scroll={false}>
        <LoadingState />
      </Screen>
    );
  }
  return <EditProfileForm profile={profile} />;
}

const FIELDS: (keyof ProfileUpdate)[] = ['fullName', 'email', 'phone', 'birthDate'];

function EditProfileForm({ profile }: { profile: UserProfile }) {
  const form = useZodForm(editProfileSchema, {
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    birthDate: profile.birthDate,
  });
  const update = useUpdateProfile();
  const avatarEditor = useAvatarEditor(profile.avatar);
  const ssoProvider =
    profile.signInMethod === 'google' ? 'Google' : profile.signInMethod === 'facebook' ? 'Facebook' : null;
  const dirty = FIELDS.some((key) => form.values[key] !== profile[key]);

  const save = form.handleSubmit((values) =>
    update.mutate(
      { ...values, email: ssoProvider ? profile.email : values.email },
      { onSuccess: () => router.back() }
    )
  );

  return (
    <Screen
      header={<ScreenHeader title="Edit Profile" />}
      footer={
        <Button onPress={save} disabled={!dirty || update.isPending}>
          <Text>{update.isPending ? 'Saving…' : 'Save Changes'}</Text>
        </Button>
      }>
      <View className="gap-8 pt-4">
        <View className="items-center gap-3">
          <EditableAvatar
            name={form.values.fullName || profile.fullName}
            avatar={profile.avatar}
            uploading={avatarEditor.uploading}
            onPress={avatarEditor.openSheet}
            className="size-24"
          />
          <Pressable onPress={avatarEditor.openSheet} accessibilityRole="button" hitSlop={8}>
            <Text className="text-sm font-semibold text-primary-strong">Change Photo</Text>
          </Pressable>
        </View>

        <FormSection title="Personal Information">
          <FormInput
            label="Full Name"
            icon={UserRoundIcon}
            placeholder="Juan Dela Cruz"
            value={form.values.fullName}
            onChangeText={(v) => form.setValue('fullName', v)}
            error={form.errors.fullName}
            autoCapitalize="words"
            textContentType="name"
          />
          <DateField
            label="Date of Birth"
            placeholder="MM/DD/YYYY"
            value={form.values.birthDate}
            onChange={(v) => form.setValue('birthDate', v)}
            error={form.errors.birthDate}
          />
        </FormSection>

        <FormSection title="Contact Details">
          {ssoProvider ? (
            <FormInput
              label="Email Address"
              icon={MailIcon}
              value={profile.email}
              editable={false}
              hint={`Verified with ${ssoProvider}. Manage it in your ${ssoProvider} account.`}
              trailing={
                <View accessible accessibilityLabel={`Verified ${ssoProvider} account`}>
                  <CheckBadge size={22} />
                </View>
              }
            />
          ) : (
            <FormInput
              label="Email Address"
              icon={MailIcon}
              placeholder="juan@email.com"
              value={form.values.email}
              onChangeText={(v) => form.setValue('email', v)}
              error={form.errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              textContentType="emailAddress"
            />
          )}
          <PhoneInput
            label="Phone Number"
            value={form.values.phone}
            onChange={(v) => form.setValue('phone', v)}
            error={form.errors.phone}
          />
        </FormSection>
      </View>
      <AvatarPickerSheet {...avatarEditor.sheetProps} />
    </Screen>
  );
}
