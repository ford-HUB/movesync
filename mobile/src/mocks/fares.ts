import type { VehicleType } from '@/types/transit';

/** Mock fare matrix in pesos: `base` covers the first `baseKm`, then `perKm` for each km after. */
const FARE_MATRIX: Record<VehicleType, { base: number; baseKm: number; perKm: number }> = {
  jeepney: { base: 13, baseKm: 4, perKm: 1.8 },
  bus: { base: 15, baseKm: 5, perKm: 2.65 },
  uv_express: { base: 30, baseKm: 4, perKm: 2.2 },
};

export function estimateFare(type: VehicleType, km: number) {
  const f = FARE_MATRIX[type];
  return Math.round(f.base + Math.max(0, Math.ceil(km) - f.baseKm) * f.perKm);
}
