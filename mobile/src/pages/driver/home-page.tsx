import { router } from 'expo-router';
import { BusFrontIcon, ClipboardListIcon, FileTextIcon, PlayIcon, RouteIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { ActionTile } from '@/components/driver/action-tile';
import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { StatusBadge } from '@/components/shared/status-badge';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useProfile } from '@/hooks/use-profile';
import { useTripStore } from '@/store/trip-store';

/** Driver Home (driver board #8). */
export function DriverHomePage() {
  const { data: vehicle } = useDriverVehicle();
  const { data: profile } = useProfile();
  const onDuty = useTripStore((s) => !!s.activeTrip);

  return (
    <Screen bottomInset={false}>
      <View className="gap-5 pt-4">
        <View className="flex-row items-center justify-between">
          <View className="gap-1">
            <Text variant="h2">Good day, Driver!</Text>
            <Text variant="muted" className="text-base">
              {onDuty ? 'You are on duty.' : 'Ready to take a trip?'}
            </Text>
          </View>
          {profile && <UserAvatar name={profile.fullName} avatar={profile.avatar} className="size-14" />}
        </View>

        {!vehicle ? (
          <LoadingState />
        ) : (
          <DriverVehicleCard
            vehicle={vehicle}
            badge={<StatusBadge label="Approved" tone="success" />}>
            <View className="mt-3 flex-row items-center gap-3 border-t border-border pt-3">
              <Icon as={RouteIcon} size={22} className="text-primary" />
              <View>
                <Text variant="muted" className="text-xs">
                  Assigned Route
                </Text>
                <Text className="text-base font-semibold">{vehicle.assignedRoute}</Text>
              </View>
            </View>
          </DriverVehicleCard>
        )}

        <View className="gap-3">
          <View className="flex-row gap-3">
            <ActionTile
              primary
              icon={PlayIcon}
              label={onDuty ? 'Resume Trip' : 'Start Trip'}
              onPress={() => router.push(onDuty ? ROUTES.driverOngoingTrip : ROUTES.driverStartTrip)}
            />
            <ActionTile icon={ClipboardListIcon} label="My Trips" onPress={() => router.navigate(ROUTES.driverTrips)} />
          </View>
          <View className="flex-row gap-3">
            <ActionTile icon={BusFrontIcon} label="My Vehicle" onPress={() => router.navigate(ROUTES.driverVehicle)} />
            <ActionTile icon={FileTextIcon} label="Documents" onPress={() => router.push(ROUTES.driverDocuments)} />
          </View>
        </View>
      </View>
    </Screen>
  );
}
