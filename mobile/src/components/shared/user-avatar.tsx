import { View } from 'react-native';

import { PresetAvatar } from '@/components/shared/preset-avatar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { ProfileAvatar } from '@/types/user';

type UserAvatarProps = {
  name: string;
  avatar?: ProfileAvatar | null;
  className?: string;
};

export function UserAvatar({ name, avatar, className }: UserAvatarProps) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

  return (
    <Avatar alt={name} className={cn('size-16', className)}>
      {avatar?.kind === 'photo' && <AvatarImage source={{ uri: avatar.url }} />}
      {avatar?.kind === 'preset' ? (
        <View className="size-full">
          <PresetAvatar presetId={avatar.presetId} />
        </View>
      ) : (
        <AvatarFallback className="bg-accent">
          <Text className="text-lg font-bold">{initials}</Text>
        </AvatarFallback>
      )}
    </Avatar>
  );
}
