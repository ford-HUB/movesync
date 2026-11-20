import type { ReactNode } from 'react';
import { View } from 'react-native';

import { VehicleIllustration } from '@/components/shared/vehicle-illustration';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { DriverVehicle } from '@/types/driver';

/** Jeepney art + "Jeepney • 01A" + subtitle (route / capacity), optional badge below. */
export function DriverVehicleCard({
  vehicle,
  subtitle,
  badge,
  children,
  className,
}: {
  vehicle: DriverVehicle;
  subtitle?: string;
  badge?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <View className={cn('rounded-2xl border border-border bg-card p-4', className)}>
      <View className="flex-row items-center gap-3">
        <VehicleIllustration type={vehicle.type} className="h-14 w-20" />
        <View className="flex-1 gap-1">
          <Text className="text-lg font-bold">{vehicle.name}</Text>
          {!!subtitle && <Text variant="muted">{subtitle}</Text>}
          {badge}
        </View>
      </View>
      {children}
    </View>
  );
}
