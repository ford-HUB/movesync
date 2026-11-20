import { Image } from 'expo-image';
import { View } from 'react-native';

import { VehicleAvatar } from '@/components/shared/vehicle-avatar';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { cn } from '@/lib/utils';
import type { VehicleType } from '@/types/transit';

/**
 * Vehicle art for detail screens. Only jeepney art exists: traditional jeepney → jeep.png,
 * UV Express → jeep modern.png. Bus art isn't provided yet, so buses get a neutral
 * placeholder (large avatar on a muted tile).
 */
export function VehicleIllustration({ type, className }: { type: VehicleType; className?: string }) {
  if (type === 'bus') {
    return (
      <View className={cn('aspect-[4/3] items-center justify-center rounded-2xl bg-muted', className)}>
        <VehicleAvatar type="bus" size="lg" />
      </View>
    );
  }
  return (
    <View className={cn('aspect-[4/3]', className)}>
      <Image
        source={type === 'uv_express' ? ILLUSTRATIONS.jeepModern : ILLUSTRATIONS.jeep}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        accessible={false}
      />
    </View>
  );
}
