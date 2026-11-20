import { View } from 'react-native';

import { AvatarPickerSheet } from '@/components/profile/avatar-picker-sheet';
import { EditableAvatar } from '@/components/profile/editable-avatar';
import { ProfileSection } from '@/components/profile/profile-section';
import { LogoutRow } from '@/components/shared/logout-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Text } from '@/components/ui/text';
import { getDriverProfileMenu } from '@/config/profile-menu';
import { useAvatarEditor } from '@/hooks/use-avatar';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useProfile } from '@/hooks/use-profile';

export function DriverProfilePage() {
  const { data: profile } = useProfile();
  const { data: vehicle } = useDriverVehicle();
  const avatarEditor = useAvatarEditor(profile?.avatar);
  const sections = getDriverProfileMenu({ assignedRoute: vehicle?.assignedRoute });

  return (
    <Screen header={<ScreenHeader title="Profile" showBack={false} />} bottomInset={false}>
      {!profile ? (
        <LoadingState />
      ) : (
        <View className="gap-6 pb-6 pt-2">
          <View className="flex-row items-center gap-4">
            <EditableAvatar
              name={profile.fullName}
              avatar={profile.avatar}
              uploading={avatarEditor.uploading}
              onPress={avatarEditor.openSheet}
            />
            <View>
              <Text className="text-lg font-bold">{profile.fullName}</Text>
              <Text variant="muted">Driver</Text>
            </View>
          </View>
          {sections.map((section) => (
            <ProfileSection key={section.id} title={section.title} items={section.items} />
          ))}
          <ProfileSection>
            <LogoutRow className="border-b-0" />
          </ProfileSection>
          <AvatarPickerSheet {...avatarEditor.sheetProps} />
        </View>
      )}
    </Screen>
  );
}
