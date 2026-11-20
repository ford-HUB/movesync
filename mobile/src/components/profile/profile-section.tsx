import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ListRow } from '@/components/shared/list-row';
import { Text } from '@/components/ui/text';
import type { ProfileMenuItem } from '@/config/profile-menu';

type ProfileSectionProps = {
  title?: string;
  items?: ProfileMenuItem[];
  children?: ReactNode;
};

export function ProfileSection({ title, items = [], children }: ProfileSectionProps) {
  return (
    <View className="gap-2">
      {!!title && (
        <Text accessibilityRole="header" className="px-1 text-sm font-semibold text-muted-foreground">
          {title}
        </Text>
      )}
      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        {items.map((item, index) => (
          <ListRow
            key={item.id}
            icon={item.icon}
            title={item.title}
            subtitle={item.subtitle}
            subtitleClassName={item.subtitleClassName}
            className={index === items.length - 1 && !children ? 'border-b-0' : undefined}
            onPress={() => (item.isTab ? router.navigate(item.href) : router.push(item.href))}
          />
        ))}
        {children}
      </View>
    </View>
  );
}
