import { CameraIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { UserAvatar } from '@/components/shared/user-avatar';
import { Icon } from '@/components/ui/icon';
import { useThemeColors } from '@/hooks/use-theme-colors';
import type { ProfileAvatar } from '@/types/user';

type EditableAvatarProps = {
  name: string;
  avatar?: ProfileAvatar | null;
  uploading?: boolean;
  onPress: () => void;
  className?: string;
};

export function EditableAvatar({ name, avatar, uploading, onPress, className }: EditableAvatarProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      disabled={uploading}
      accessibilityRole="button"
      accessibilityLabel="Change profile photo"
      accessibilityState={{ busy: uploading }}
      className="relative self-center active:opacity-80">
      <UserAvatar name={name} avatar={avatar} className={className} />
      <View className="absolute -bottom-0.5 -right-0.5 size-8 items-center justify-center rounded-full border-2 border-background bg-primary">
        {uploading ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <Icon as={CameraIcon} size={16} className="text-primary-foreground" />
        )}
      </View>
    </Pressable>
  );
}
