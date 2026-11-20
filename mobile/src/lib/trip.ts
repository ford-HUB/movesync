import { VEHICLE_TYPES } from '@/constants/vehicle-types';
import type { RideLeg, TripOption, VehicleType } from '@/types/transit';

const TRANSFER_PENALTY_MIN = 8;

/** Weighted cost used for the default "Best" order. */
export const tripScore = (o: TripOption) => o.totalMin + o.transfers * TRANSFER_PENALTY_MIN + o.walkMin * 0.5;

/** "Jeepney 04B" */
export const rideName = (type: VehicleType, code: string) => `${VEHICLE_TYPES[type].label} ${code}`;

export const rideLegs = (option: TripOption) => option.legs.filter((l): l is RideLeg => l.kind === 'ride');

/** Minutes from now until the leg's vehicle is at its boarding stop. */
export function minutesUntilDeparture(option: TripOption, leg: RideLeg) {
  let min = 0;
  for (const l of option.legs) {
    if (l === leg) return min + l.waitMin;
    min += l.minutes + (l.kind === 'ride' ? l.waitMin : 0);
  }
  return min;
}
