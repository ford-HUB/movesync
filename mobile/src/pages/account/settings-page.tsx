import { router } from 'expo-router';
import {
  BellIcon,
  CircleHelpIcon,
  DatabaseIcon,
  GlobeIcon,
  MapPinIcon,
  UserIcon,
} from 'lucide-react-native';
import { View } from 'react-native';

import { ListRow } from '@/components/shared/list-row';
import { LogoutRow } from '@/components/shared/logout-row';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/auth-store';
import { useSettingsStore } from '@/store/settings-store';

export function SettingsPage() {
  const role = useAuthStore((s) => s.session?.role ?? 'commuter');
  const settings = useSettingsStore();
  const r =
    role === 'driver'
      ? { profile: ROUTES.driverEditProfile, help: ROUTES.driverHelp }
      : { profile: ROUTES.commuterEditProfile, help: ROUTES.commuterHelp };

  return (
    <Screen header={<ScreenHeader title="Settings" />}>
      <View className="pt-1">
        <ListRow icon={UserIcon} title="Account" onPress={() => router.push(r.profile)} />
        <ListRow
          icon={BellIcon}
          title="Notifications"
          right={
            <Switch
              checked={settings.pushNotifications}
              onCheckedChange={settings.setPushNotifications}
              accessibilityLabel="Push notifications"
            />
          }
        />
        <ListRow
          icon={MapPinIcon}
          title="Location Services"
          right={
            <Switch
              checked={settings.locationServices}
              onCheckedChange={settings.setLocationServices}
              accessibilityLabel="Location services"
            />
          }
        />
        <ListRow
          icon={GlobeIcon}
          title="Language"
          right={<Text variant="muted">{settings.language} ›</Text>}
          onPress={() => {}}
        />
        <ListRow icon={DatabaseIcon} title="Data & Storage" onPress={() => {}} />
        <ListRow icon={CircleHelpIcon} title="Help & Support" onPress={() => router.push(r.help)} />
        <LogoutRow />
      </View>
    </Screen>
  );
}
