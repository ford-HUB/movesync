import { distanceKm, pathLengthKm } from '@/lib/geo';
import { tripScore } from '@/lib/trip';
import { estimateFare } from '@/mocks/fares';
import { MOCK_VEHICLES } from '@/mocks/vehicles';
import type { LatLng, Place, RideLeg, Stop, TransitRoute, TripLeg, TripOption, Vehicle, WalkLeg } from '@/types/transit';

// Stand-in for the server's PostGIS route matching: brute-forces stop pairs on mock routes.
const WALK_MIN_PER_KM = 12;
const RIDE_MIN_PER_KM = 3.2;
const DWELL_MIN_PER_STOP = 0.5;
/** Straight-line → street distance multipliers. */
const WALK_DETOUR = 1.3;
const ROAD_DETOUR = 1.25;
const MAX_WALK_KM = 1.6;
const WALK_ONLY_MAX_KM = 1.2;
const TRANSFER_RADIUS_KM = 0.25;
const MIN_WALK_KM = 0.05;
const HEADWAY_MIN = 12;
/** Jeepneys pick up along the road, so a rider can still catch one that reaches the stop slightly early. */
const CATCH_TOLERANCE_MIN = 1;
const MAX_OPTIONS = 5;

/** Mock routes are drawn one way; riders can take them in both directions. */
type Direction = { route: TransitRoute; stops: Stop[]; forward: boolean };

const directionsOf = (routes: TransitRoute[]): Direction[] =>
  routes.flatMap((route) => [
    { route, stops: route.stops, forward: true },
    { route, stops: [...route.stops].reverse(), forward: false },
  ]);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const legMinutes = (legs: TripLeg[]) => sum(legs.map((l) => l.minutes + (l.kind === 'ride' ? l.waitMin : 0)));

function walk(from: LatLng, to: LatLng, toName: string): WalkLeg[] {
  const km = distanceKm(from, to) * WALK_DETOUR;
  if (km < MIN_WALK_KM) return [];
  return [{ kind: 'walk', distanceKm: km, minutes: Math.max(1, Math.round(km * WALK_MIN_PER_KM)), toName, path: [from, to] }];
}

/** Next vehicle reaching stop `boardIdx` no earlier than `notBeforeMin` from now. */
function nextArrival(dir: Direction, boardIdx: number, notBeforeMin: number): { waitMin: number; vehicle?: Vehicle } {
  if (dir.forward) {
    const live = MOCK_VEHICLES.filter((v) => v.routeId === dir.route.id && v.currentStopIndex <= boardIdx)
      .map((v) => ({
        vehicle: v,
        eta: boardIdx === v.currentStopIndex ? 1 : v.stopEtasMin[boardIdx - v.currentStopIndex - 1],
      }))
      .filter((c) => c.eta !== undefined && c.eta >= notBeforeMin - CATCH_TOLERANCE_MIN)
      .sort((a, b) => a.eta - b.eta)[0];
    if (live) return { waitMin: Math.max(0, live.eta - notBeforeMin), vehicle: live.vehicle };
  }
  return { waitMin: HEADWAY_MIN / 2 };
}

function ride(dir: Direction, from: number, to: number, reachStopAtMin: number): RideLeg {
  const stops = dir.stops.slice(from, to + 1);
  const km = pathLengthKm(stops.map((s) => s.coord)) * ROAD_DETOUR;
  const next = nextArrival(dir, from, reachStopAtMin);
  return {
    kind: 'ride',
    routeId: dir.route.id,
    routeCode: dir.route.code,
    vehicleType: dir.route.vehicleType,
    towards: dir.stops[dir.stops.length - 1].name,
    stops,
    distanceKm: km,
    minutes: Math.max(2, Math.round(km * RIDE_MIN_PER_KM + (to - from) * DWELL_MIN_PER_STOP)),
    fare: estimateFare(dir.route.vehicleType, km),
    waitMin: Math.round(next.waitMin),
    nextVehicleId: next.vehicle?.id,
    nextVehicleName: next.vehicle?.name,
    nextOccupancy: next.vehicle?.occupancy,
  };
}

function toOption(id: string, legs: TripLeg[]): TripOption {
  const rides = legs.filter((l): l is RideLeg => l.kind === 'ride');
  const walks = legs.filter((l): l is WalkLeg => l.kind === 'walk');
  return {
    id,
    legs,
    totalMin: legMinutes(legs),
    fare: sum(rides.map((r) => r.fare)),
    walkMin: sum(walks.map((w) => w.minutes)),
    transfers: Math.max(0, rides.length - 1),
  };
}

const keepBest = (best: TripOption | undefined, next: TripOption) =>
  !best || next.totalMin < best.totalMin ? next : best;

const dirKey = (d: Direction) => `${d.route.id}.${d.forward ? 'f' : 'r'}`;

function directOptions(dirs: Direction[], from: Place, to: Place) {
  const options: TripOption[] = [];
  for (const dir of dirs) {
    let best: TripOption | undefined;
    dir.stops.forEach((board, i) => {
      if (distanceKm(from.coord, board.coord) > MAX_WALK_KM) return;
      for (let j = i + 1; j < dir.stops.length; j++) {
        const alight = dir.stops[j];
        if (distanceKm(alight.coord, to.coord) > MAX_WALK_KM) continue;
        const walkIn = walk(from.coord, board.coord, board.name);
        const legs = [...walkIn, ride(dir, i, j, legMinutes(walkIn)), ...walk(alight.coord, to.coord, to.name)];
        best = keepBest(best, toOption(`${dirKey(dir)}:${i}-${j}`, legs));
      }
    });
    if (best) options.push(best);
  }
  return options;
}

function transferOptions(dirs: Direction[], from: Place, to: Place) {
  const options: TripOption[] = [];
  for (const a of dirs) {
    for (const b of dirs) {
      if (a.route.id === b.route.id) continue;
      let best: TripOption | undefined;
      a.stops.forEach((board, i) => {
        if (distanceKm(from.coord, board.coord) > MAX_WALK_KM) return;
        for (let k = i + 1; k < a.stops.length; k++) {
          b.stops.forEach((transfer, m) => {
            if (distanceKm(a.stops[k].coord, transfer.coord) > TRANSFER_RADIUS_KM) return;
            for (let n = m + 1; n < b.stops.length; n++) {
              if (distanceKm(b.stops[n].coord, to.coord) > MAX_WALK_KM) continue;
              const walkIn = walk(from.coord, board.coord, board.name);
              const first = ride(a, i, k, legMinutes(walkIn));
              const change = walk(a.stops[k].coord, transfer.coord, transfer.name);
              const second = ride(b, m, n, legMinutes([...walkIn, first, ...change]));
              const legs = [...walkIn, first, ...change, second, ...walk(b.stops[n].coord, to.coord, to.name)];
              best = keepBest(best, toOption(`${dirKey(a)}:${i}-${k}+${dirKey(b)}:${m}-${n}`, legs));
            }
          });
        }
      });
      if (best) options.push(best);
    }
  }
  return options;
}

const dominates = (p: TripOption, o: TripOption) =>
  p !== o &&
  p.totalMin <= o.totalMin &&
  p.fare <= o.fare &&
  p.walkMin <= o.walkMin &&
  p.transfers <= o.transfers &&
  (p.totalMin < o.totalMin || p.fare < o.fare || p.walkMin < o.walkMin || p.transfers < o.transfers);

export function planTrip(routes: TransitRoute[], from: Place, to: Place): TripOption[] {
  const dirs = directionsOf(routes);
  const candidates = [...directOptions(dirs, from, to), ...transferOptions(dirs, from, to)];
  if (distanceKm(from.coord, to.coord) <= WALK_ONLY_MAX_KM) {
    candidates.push(toOption('walk', walk(from.coord, to.coord, to.name)));
  }
  return candidates
    .filter((o) => o.legs.length > 0 && !candidates.some((p) => dominates(p, o)))
    .sort((a, b) => tripScore(a) - tripScore(b))
    .slice(0, MAX_OPTIONS);
}
