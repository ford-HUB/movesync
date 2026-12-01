import type { TransitRoute } from '@/types/transit';

export type FareType = NonNullable<TransitRoute['fareType']>;
export type FareRule = { baseFareCentavos: number; baseKm: number; perKmCentavos: number };

const DEFAULT_TABLE: Record<FareType, FareRule> = {
  jeepney: { baseFareCentavos: 1400, baseKm: 4, perKmCentavos: 200 },
  modern_jeepney: { baseFareCentavos: 1700, baseKm: 4, perKmCentavos: 240 },
  bus: { baseFareCentavos: 1500, baseKm: 5, perKmCentavos: 249 },
  uv_express: { baseFareCentavos: 3000, baseKm: 4, perKmCentavos: 260 },
};

let table: Record<FareType, FareRule> = { ...DEFAULT_TABLE };
let discountPercent = 20;

export function setFareTable(next: { discountPercent: number; fares: ({ vehicleType: FareType } & FareRule)[] }) {
  discountPercent = next.discountPercent;
  table = { ...DEFAULT_TABLE };
  for (const { vehicleType, ...rule } of next.fares) table[vehicleType] = rule;
}

export function estimateFare(type: FareType, km: number) {
  const rule = table[type];
  return Math.round((rule.baseFareCentavos + Math.max(0, Math.ceil(km) - rule.baseKm) * rule.perKmCentavos) / 100);
}

export const discountedFare = (fare: number) => Math.round(fare * (1 - discountPercent / 100));

export const fareDiscountPercent = () => discountPercent;
