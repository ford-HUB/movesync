import { router } from 'expo-router';
import { FileTextIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { KeyValueRow } from '@/components/shared/key-value-row';
import { ListRow } from '@/components/shared/list-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { useDriverVehicle } from '@/hooks/use-driver';

/** My Vehicle — not drawn on the board; composed from the Approved card + key-value rows. */
export function DriverVehiclePage() {
  const { data: v } = useDriverVehicle();

  return (
    <Screen header={<ScreenHeader title="My Vehicle" showBack={false} />} bottomInset={false}>
      {!v ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <VehicleIllustration type={v.type} className="h-44 self-center" />
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold">{v.name}</Text>
            <StatusBadge label="Approved" tone="success" />
          </View>
          <View>
            <KeyValueRow label="Plate Number" value={v.plateNumber} />
            <KeyValueRow label="Vehicle Type" value={VEHICLE_TYPES[v.type].label} />
            <KeyValueRow label="Model" value={v.model} />
            <KeyValueRow label="Capacity" value={`${v.capacity} seats`} />
            <KeyValueRow label="Assigned Route" value={v.assignedRoute} last />
          </View>
          <ListRow variant="card" icon={FileTextIcon} title="Vehicle Documents" onPress={() => router.push(ROUTES.driverDocuments)} />
        </View>
      )}
    </Screen>
  );
}
