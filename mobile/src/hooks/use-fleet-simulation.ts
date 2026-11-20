import { useCallback, useEffect, useState } from 'react';

import { lineLengthKm, poseAt, predictArrival, vehicleKmAt } from '@/lib/fleet-sim';
import { distanceKm } from '@/lib/geo';
import type { FleetSeed, LiveFleet, LiveLine, LiveStop, Vehicle, VehiclePose } from '@/types/transit';

// Mock of the live fleet feed: the demo clock runs faster than real time so movement is visible.
const SIM_TIME_SCALE = 4;
const TICK_MS = 100;
/** Only vehicles this close (along their route) count as "coming to your stop". */
export const NEAR_RADIUS_KM = 4;

export type Arrival = { stopKm: number; distanceKm: number; etaMin: number };

export type LiveVehicle = {
  vehicle: Vehicle;
  seed: FleetSeed;
  line: LiveLine;
  pose: VehiclePose;
  /** Set when the vehicle is near and its route still passes the waiting stop. */
  arrival: Arrival | null;
};

function nearestStopName(stops: LiveStop[], vehicle: VehiclePose) {
  let best: LiveStop | undefined;
  for (const s of stops) {
    if (!best || distanceKm(s.coord, vehicle.coord) < distanceKm(best.coord, vehicle.coord)) best = s;
  }
  return best ? `Near ${best.name}` : '—';
}

export function useFleetSimulation(fleet: LiveFleet | undefined, waitingStopId: string) {
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const simSecondsAt = (ms: number) => ((ms - startedAt) / 1000) * SIM_TIME_SCALE;
  const simSeconds = simSecondsAt(now);
  // Stable identity keeps the memoized 3D layer from re-rendering on every tick.
  const simSecondsNow = useCallback(() => ((Date.now() - startedAt) / 1000) * SIM_TIME_SCALE, [startedAt]);
  const waitingStop = fleet?.stops.find((s) => s.id === waitingStopId);

  const vehicles: LiveVehicle[] = [];
  for (const seed of fleet?.seeds ?? []) {
    const line = fleet?.lines.find((l) => l.routeId === seed.routeId);
    const base = fleet?.vehicles.find((v) => v.id === seed.vehicleId);
    if (!line || !base || lineLengthKm(line) === 0) continue;
    const pose = poseAt(line, vehicleKmAt(seed, line, simSeconds));
    const ahead = predictArrival(line, pose.km, waitingStopId, seed.speedKph);
    const arrival = ahead && ahead.distanceKm <= NEAR_RADIUS_KM ? ahead : null;
    vehicles.push({
      seed,
      line,
      pose,
      arrival,
      vehicle: {
        ...base,
        coord: pose.coord,
        currentLocation: fleet ? nearestStopName(fleet.stops, pose) : base.currentLocation,
        etaMin: arrival ? Math.max(1, Math.round(arrival.etaMin)) : base.etaMin,
        distanceKm: arrival
          ? Math.round(arrival.distanceKm * 10) / 10
          : waitingStop
            ? Math.round(distanceKm(pose.coord, waitingStop.coord) * 10) / 10
            : base.distanceKm,
      },
    });
  }

  const passing = vehicles
    .filter((v): v is LiveVehicle & { arrival: Arrival } => v.arrival !== null)
    .sort((a, b) => a.arrival.etaMin - b.arrival.etaMin);

  return {
    vehicles,
    passing,
    waitingStop,
    /** Read inside the render loop of the 3D layer for smooth, per-frame motion. */
    simSecondsNow,
  };
}
