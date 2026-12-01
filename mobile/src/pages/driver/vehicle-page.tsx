import { router } from 'expo-router';
import { FileTextIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { KeyValueRow } from '@/components/shared/key-value-row';
import { ListRow } from '@/components/shared/list-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { VehicleModelSection } from '@/components/driver/vehicle-model-section';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { PlyModelView } from '@/components/transit/ply-model-view';
import { Text } from '@/components/ui/text';
import { ROUTES } from '@/constants/routes';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { useDriverVehicle } from '@/hooks/use-driver';
import { useMyVehicleModel } from '@/hooks/use-vehicle-model';

export function DriverVehiclePage() {
  const { data: v } = useDriverVehicle();
  const { data: model } = useMyVehicleModel();

  return (
    <Screen header={<ScreenHeader title="My Vehicle" showBack={false} />} bottomInset={false}>
      {!v ? (
        <LoadingState />
      ) : (
        <View className="gap-4 pt-2">
          <PlyModelView
            modelId={model?.active?.id ?? null}
            type={v.type}
            label={`3D model of ${v.plateNumber}`}
            caption="Drag to turn your 3D model"
            className="h-56"
            fallback={<VehicleIllustration type={v.type} className="h-44 self-center" />}
          />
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
          <VehicleModelSection />
          <ListRow variant="card" icon={FileTextIcon} title="Vehicle Documents" onPress={() => router.push(ROUTES.driverDocuments)} />
        </View>
      )}
    </Screen>
  );
}
