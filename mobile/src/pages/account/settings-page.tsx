import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  BellIcon,
  CircleHelpIcon,
  DatabaseIcon,
  MapPinIcon,
  UserIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ListRow } from '@/components/shared/list-row';
import { LogoutRow } from '@/components/shared/logout-row';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Switch } from '@/components/ui/switch';
import { ROUTES } from '@/constants/routes';
import { useProfile, useSetRideAlerts } from '@/hooks/use-profile';
import { transitKeys } from '@/hooks/use-transit';
import { useAuthStore } from '@/store/auth-store';
import { useSettingsStore } from '@/store/settings-store';

export function SettingsPage() {
  const role = useAuthStore((s) => s.session?.role ?? 'commuter');
  const settings = useSettingsStore();
  const { data: profile } = useProfile();
  const rideAlerts = useSetRideAlerts();
  const queryClient = useQueryClient();
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  const setLocation = (on: boolean) => {
    settings.setLocationServices(on);
    void queryClient.invalidateQueries({ queryKey: transitKeys.userLocation() });
  };

  const clearCache = async () => {
    setClearing(false);
    queryClient.clear();
    await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]).catch(() => undefined);
    setCleared(true);
  };
  const r =
    role === 'driver'
      ? { profile: ROUTES.driverEditProfile, help: ROUTES.driverHelp }
      : { profile: ROUTES.commuterEditProfile, help: ROUTES.commuterHelp };

  return (
    <Screen header={<ScreenHeader title="Settings" />}>
      <View className="pt-1">
        <ListRow icon={UserIcon} title="Account" onPress={() => router.push(r.profile)} />
        {role === 'commuter' ? (
          <ListRow
            icon={BellIcon}
            title="Rider alerts"
            subtitle={
              rideAlerts.error
                ? "Couldn't save. Try again."
                : 'Alerts when your ride is approaching or loses its GPS signal'
            }
            right={
              <Switch
                checked={profile?.rideAlerts ?? true}
                disabled={!profile || rideAlerts.isPending}
                onCheckedChange={(on) => rideAlerts.mutate(on)}
                accessibilityLabel="Rider alerts"
              />
            }
          />
        ) : null}
        <ListRow
          icon={MapPinIcon}
          title="Location Services"
          subtitle={
            role === 'driver'
              ? 'For nearby features. Your vehicle still shares GPS while on a trip.'
              : 'Shows vehicles and stops near you. Off = Cebu City centre.'
          }
          right={
            <Switch
              checked={settings.locationServices}
              onCheckedChange={setLocation}
              accessibilityLabel="Location services"
            />
          }
        />
        <ListRow
          icon={DatabaseIcon}
          title="Data & Storage"
          subtitle={cleared ? 'Cached data cleared' : 'Clear cached data and map images'}
          onPress={() => setClearing(true)}
        />
        <ListRow icon={CircleHelpIcon} title="Help & Support" onPress={() => router.push(r.help)} />
        <LogoutRow />
      </View>
      <ConfirmDialog
        open={clearing}
        onCancel={() => setClearing(false)}
        onConfirm={() => void clearCache()}
        title="Clear cached data?"
        message="Saved screens and map images are removed from this phone and loaded again from the server. You stay signed in."
        confirmLabel="Clear"
      />
    </Screen>
  );
}
