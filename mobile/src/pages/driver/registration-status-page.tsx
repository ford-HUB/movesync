import { router } from 'expo-router';
import { ClockIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { DriverVehicleCard } from '@/components/driver/driver-vehicle-card';
import { CheckBadge } from '@/components/shared/check-badge';
import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { useDriverVehicle, useRegistrationStatus } from '@/hooks/use-driver';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

const CHECKLIST = ['Account Submitted', 'Documents Uploaded', 'Vehicle Details Submitted'];

/** Registration Status: Pending Verification (driver board #6) → Approved! (#7). */
export function RegistrationStatusPage() {
  const { data: status } = useRegistrationStatus();
  const { data: vehicle } = useDriverVehicle();
  const approved = status === 'approved';

  const leave = () => {
    router.replace(ROUTES.entry);
    useAuthStore.getState().signOut();
  };

  return (
    <Screen
      header={<ScreenHeader variant="large" title="Registration Status" onBack={approved ? undefined : leave} />}
      footer={
        approved && (
          <Button
            onPress={() => {
              useAuthStore.setState({ driverRegistrationSubmittedAt: null });
              router.replace(ROUTES.driverHome);
            }}>
            <Text>View Dashboard</Text>
          </Button>
        )
      }>
      {!status ? (
        <LoadingState />
      ) : approved ? (
        <View className="gap-4 pt-2">
          <View className="items-center gap-2 rounded-2xl bg-success-tint p-6">
            <CheckBadge size={52} />
            <Text className="text-2xl font-bold">Approved!</Text>
            <Text variant="muted" className="text-center leading-5">
              Your driver and vehicle{'\n'}registration has been verified.
            </Text>
          </View>
          {vehicle && (
            <DriverVehicleCard vehicle={vehicle}>
              <View className="mt-2">
                <KeyValueRow label="Plate Number" value={vehicle.plateNumber} />
                <KeyValueRow label="Capacity" value={`${vehicle.capacity} seats`} />
                <KeyValueRow label="Assigned Route" value={vehicle.assignedRoute} last />
              </View>
            </DriverVehicleCard>
          )}
        </View>
      ) : (
        <View className="gap-4 pt-2">
          <View className="items-center gap-2 rounded-2xl bg-accent p-6">
            <Icon as={ClockIcon} size={48} className="text-primary-strong" />
            <Text className="text-xl font-bold text-warning-strong">Pending Verification</Text>
            <Text variant="muted" className="text-center leading-5">
              Your registration is under review{'\n'}by an administrator.
            </Text>
          </View>
          <View className="rounded-2xl border border-border px-4">
            {CHECKLIST.map((item) => (
              <ChecklistRow key={item} label={item} done />
            ))}
            <ChecklistRow label="Under Review" last />
          </View>
          <Text variant="muted" className="text-center text-xs">
            This page updates automatically once you&apos;re approved.
          </Text>
        </View>
      )}
    </Screen>
  );
}

function ChecklistRow({ label, done, last }: { label: string; done?: boolean; last?: boolean }) {
  return (
    <View className={cn('min-h-14 flex-row items-center gap-3', !last && 'border-b border-border')}>
      {done ? (
        <CheckBadge />
      ) : (
        <View className="size-6 items-center justify-center rounded-full bg-warning">
          <Icon as={ClockIcon} size={14} className="text-white" />
        </View>
      )}
      <Text className={cn('text-base', !done && 'font-semibold')}>{label}</Text>
    </View>
  );
}
