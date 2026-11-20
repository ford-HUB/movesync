import { BusFrontIcon, BusIcon, CarFrontIcon, VanIcon, type LucideIcon } from 'lucide-react-native';

import type { VehicleType } from '@/types/transit';

/**
 * Vehicle type → label, glyph and avatar colors. Avatar color encodes TYPE only; status is
 * always shown with a StatusBadge (status colors are never used decoratively).
 */
export const VEHICLE_TYPES: Record<
  VehicleType,
  { label: string; icon: LucideIcon; stopIcon: LucideIcon; avatar: string; glyph: string }
> = {
  jeepney: {
    label: 'Jeepney',
    icon: BusFrontIcon,
    stopIcon: BusFrontIcon,
    avatar: 'bg-primary',
    glyph: 'text-primary-foreground',
  },
  bus: { label: 'Bus', icon: BusIcon, stopIcon: BusIcon, avatar: 'bg-info', glyph: 'text-white' },
  uv_express: {
    label: 'UV Express',
    icon: CarFrontIcon,
    stopIcon: VanIcon,
    avatar: 'bg-foreground',
    glyph: 'text-background',
  },
};

export const VEHICLE_TYPE_ORDER: VehicleType[] = ['bus', 'jeepney', 'uv_express'];
