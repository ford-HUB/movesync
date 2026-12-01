import { useEffect, useState } from 'react';

import { lineLengthKm, poseAt, vehicleKmAt } from '@/lib/fleet-sim';
import { distanceKm } from '@/lib/geo';
import { liveSecondsNow } from '@/lib/live-clock';
import type { FleetSeed, LiveFleet, LiveLine, LiveStop, Vehicle, VehiclePose } from '@/types/transit';

const TICK_MS = 250;
export const NEAR_RADIUS_KM = 4;

export type Arrival = { stopKm: number; distanceKm: number; etaMin: number };

export type LiveVehicle = {
  vehicle: Vehicle;
  seed: FleetSeed;
  line: LiveLine;
  pose: VehiclePose;
  arrival: Arrival | null;
};

export function nearestStop(stops: LiveStop[], coord: { lat: number; lng: number } | undefined) {
  if (!coord) return undefined;
  let best: LiveStop | undefined;
  for (const stop of stops) {
    if (!best || distanceKm(stop.coord, coord) < distanceKm(best.coord, coord)) best = stop;
  }
  return best;
}

export function useFleetSimulation(fleet: LiveFleet | undefined, waitingStopId: string) {
  const [seconds, setSeconds] = useState(liveSecondsNow);

  useEffect(() => {
    const id = setInterval(() => setSeconds(liveSecondsNow()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const waitingStop = fleet?.stops.find((s) => s.id === waitingStopId);

  const vehicles: LiveVehicle[] = [];
  for (const seed of fleet?.seeds ?? []) {
    const line = fleet?.lines.find((l) => l.routeId === seed.routeId);
    const base = fleet?.vehicles.find((v) => v.id === seed.vehicleId);
    if (!line || !base || lineLengthKm(line) === 0) continue;
    const pose = poseAt(line, vehicleKmAt(seed, line, seconds));
    const stopOnLine = line.stops.find((s) => s.stopId === waitingStopId);
    const ahead = stopOnLine && stopOnLine.km >= pose.km ? stopOnLine.km - pose.km : null;
    const arrival =
      ahead !== null && ahead <= NEAR_RADIUS_KM
        ? { stopKm: stopOnLine!.km, distanceKm: Math.round(ahead * 10) / 10, etaMin: Math.max(1, base.etaMin) }
        : null;
    vehicles.push({
      seed,
      line,
      pose,
      arrival,
      vehicle: {
        ...base,
        coord: pose.coord,
        distanceKm: arrival
          ? arrival.distanceKm
          : waitingStop
            ? Math.round(distanceKm(pose.coord, waitingStop.coord) * 10) / 10
            : base.distanceKm,
      },
    });
  }

  const passing = vehicles
    .filter((v): v is LiveVehicle & { arrival: Arrival } => v.arrival !== null)
    .sort((a, b) => a.arrival.etaMin - b.arrival.etaMin);

  return { vehicles, passing, waitingStop, simSecondsNow: liveSecondsNow };
}
