import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { TabDef } from '@/config/navigation';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { cn } from '@/lib/utils';

/**
 * Bottom tab bar from the boards: icon + label, active = yellow icon with a dark label
 * (yellow text fails contrast on white), inactive = gray.
 *
 * The tab bar always pads its bottom by the safe-area inset (home indicator / gesture bar),
 * so a custom height must include that inset or the icon and label get squeezed together.
 */
export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 6,
        },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused }) => (
              <Icon
                as={tab.icon}
                size={24}
                className={focused ? 'text-primary' : 'text-muted-foreground'}
              />
            ),
            tabBarLabel: ({ focused }) => (
              <Text
                className={cn(
                  'text-xs',
                  focused ? 'font-semibold text-foreground' : 'text-muted-foreground'
                )}>
                {tab.title}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
