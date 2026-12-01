import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { KeyValueRow } from '@/components/shared/key-value-row';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { SegmentedControl } from '@/components/shared/segmented-control';
import { OccupancyBadge } from '@/components/shared/status-badge';
import { StopTimeline } from '@/components/shared/stop-timeline';
import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { PlyModelView } from '@/components/transit/ply-model-view';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ROUTES, routeTo } from '@/constants/routes';
import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import { useTransitRoute, useVehicle } from '@/hooks/use-transit';
import { stopTimelineItems } from '@/pages/commuter/timeline';

export function VehicleDetailsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: v } = useVehicle(id);
  const { data: route } = useTransitRoute(v?.routeId);
  const [tab, setTab] = useState<'details' | 'route'>('details');

  return (
    <Screen
      header={<ScreenHeader title={v?.name ?? 'Vehicle'} backHref={ROUTES.commuterHome} />}
      footer={
        v && (
          <Button onPress={() => router.push(routeTo.tracking(v.id))}>
            <Text>Track Live</Text>
          </Button>
        )
      }>
      {!v ? (
        <LoadingState />
      ) : (
        <View className="gap-4">
          <PlyModelView
            modelId={v.modelId}
            type={v.type}
            label={`3D model of ${v.plateNumber}`}
            className="h-56"
            fallback={<VehicleIllustration type={v.type} className="h-44 self-center" />}
          />
          <SegmentedControl
            options={[
              { value: 'details', label: 'Details' },
              { value: 'route', label: 'Route' },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'details' ? (
            <View>
              <KeyValueRow label="Plate Number" value={v.plateNumber} />
              <KeyValueRow label="Vehicle Type" value={VEHICLE_TYPES[v.type].label} />
              <KeyValueRow label="Capacity" value={`${v.capacity} passengers`} />
              <KeyValueRow
                label="Current Occupancy"
                value={
                  <View className="flex-row items-center gap-2">
                    <OccupancyBadge status={v.occupancy} />
                    <Text className="text-sm font-semibold">{v.occupancyLevel} / 5</Text>
                  </View>
                }
              />
              <KeyValueRow label="Driver" value={v.driverName} />
              <KeyValueRow label="Last Updated" value={`${v.lastUpdatedMin} min ago`} last />
            </View>
          ) : route ? (
            <StopTimeline stops={stopTimelineItems(route, v)} currentIndex={v.currentStopIndex} />
          ) : (
            <LoadingState />
          )}
        </View>
      )}
    </Screen>
  );
}
