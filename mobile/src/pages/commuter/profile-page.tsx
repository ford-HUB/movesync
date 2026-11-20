import { View } from 'react-native';

import { AvatarPickerSheet } from '@/components/profile/avatar-picker-sheet';
import { EditableAvatar } from '@/components/profile/editable-avatar';
import { ProfileSection } from '@/components/profile/profile-section';
import { LogoutRow } from '@/components/shared/logout-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Text } from '@/components/ui/text';
import { COMMUTER_PROFILE_MENU } from '@/config/profile-menu';
import { useAvatarEditor } from '@/hooks/use-avatar';
import { useProfile } from '@/hooks/use-profile';

export function CommuterProfilePage() {
  const { data: profile } = useProfile();
  const avatarEditor = useAvatarEditor(profile?.avatar);

  return (
    <Screen header={<ScreenHeader showBack={false} title="Profile" />} bottomInset={false}>
      {!profile ? (
        <LoadingState />
      ) : (
        <View className="gap-6 pb-6 pt-2">
          <View className="items-center gap-1">
            <View className="mb-2">
              <EditableAvatar
                name={profile.fullName}
                avatar={profile.avatar}
                uploading={avatarEditor.uploading}
                onPress={avatarEditor.openSheet}
                className="size-20"
              />
            </View>
            <Text className="text-lg font-bold">{profile.fullName}</Text>
            <Text variant="muted">{profile.email}</Text>
            <Text variant="muted">Commuter</Text>
          </View>
          {COMMUTER_PROFILE_MENU.map((section) => (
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
