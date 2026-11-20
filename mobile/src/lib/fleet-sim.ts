import { distanceKm } from '@/lib/geo';
import type { FleetSeed, LatLng, LiveLine, LiveStop, TransitRoute, VehiclePose } from '@/types/transit';

const STOP_SNAP_KM = 0.04;
const HEADING_SPAN_KM = 0.025;

export function cumulativeKm(path: LatLng[]) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + distanceKm(path[i - 1], path[i]));
  return cum;
}

const lerp = (a: LatLng, b: LatLng, t: number): LatLng => ({
  lat: a.lat + (b.lat - a.lat) * t,
  lng: a.lng + (b.lng - a.lng) * t,
});

export function pointAtKm({ path, cumKm }: Pick<LiveLine, 'path' | 'cumKm'>, km: number): LatLng {
  const length = cumKm[cumKm.length - 1];
  const d = Math.min(Math.max(km, 0), length);
  let i = 1;
  while (i < cumKm.length - 1 && cumKm[i] < d) i++;
  const seg = cumKm[i] - cumKm[i - 1];
  return lerp(path[i - 1], path[i], seg > 0 ? (d - cumKm[i - 1]) / seg : 0);
}

/** Distance along the line of the point nearest to `coord`, and how far off the line it is. */
export function projectOntoLine({ path, cumKm }: Pick<LiveLine, 'path' | 'cumKm'>, coord: LatLng) {
  const kx = Math.cos((coord.lat * Math.PI) / 180);
  let best = { km: 0, offKm: Infinity };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const bx = (b.lng - a.lng) * kx;
    const by = b.lat - a.lat;
    const px = (coord.lng - a.lng) * kx;
    const py = coord.lat - a.lat;
    const len2 = bx * bx + by * by;
    const t = len2 > 0 ? Math.min(Math.max((px * bx + py * by) / len2, 0), 1) : 0;
    const offKm = distanceKm(coord, lerp(a, b, t));
    if (offKm < best.offKm) best = { km: cumKm[i - 1] + (cumKm[i] - cumKm[i - 1]) * t, offKm };
  }
  return best;
}

export function bearingDeg(a: LatLng, b: LatLng) {
  const toRad = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * toRad) * Math.cos(b.lat * toRad);
  const x =
    Math.cos(a.lat * toRad) * Math.sin(b.lat * toRad) -
    Math.sin(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.cos((b.lng - a.lng) * toRad);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export const lineLengthKm = (line: Pick<LiveLine, 'cumKm'>) => line.cumKm[line.cumKm.length - 1];

export function poseAt(line: LiveLine, km: number): VehiclePose {
  const behind = pointAtKm(line, km - HEADING_SPAN_KM);
  const ahead = pointAtKm(line, km + HEADING_SPAN_KM);
  return { coord: pointAtKm(line, km), bearingDeg: bearingDeg(behind, ahead), km };
}

/** Vehicles loop: after the last stop they start the line again from the first. */
export function vehicleKmAt(seed: FleetSeed, line: LiveLine, simSeconds: number) {
  const length = lineLengthKm(line);
  const km = seed.startKm + (seed.speedKph * simSeconds) / 3600;
  return ((km % length) + length) % length;
}

export function sliceLine(line: LiveLine, fromKm: number, toKm: number): LatLng[] {
  const inside = line.path.filter((_, i) => line.cumKm[i] > fromKm && line.cumKm[i] < toKm);
  return [pointAtKm(line, fromKm), ...inside, pointAtKm(line, toKm)];
}

/** Along-route distance and ETA to a stop still ahead of the vehicle; null once it has passed. */
export function predictArrival(line: LiveLine, vehicleKm: number, stopId: string, speedKph: number) {
  const stop = line.stops.find((s) => s.stopId === stopId);
  if (!stop || stop.km < vehicleKm) return null;
  const remainingKm = stop.km - vehicleKm;
  return { stopKm: stop.km, distanceKm: remainingKm, etaMin: (remainingKm / speedKph) * 60 };
}

/** Attaches each stop to every line that runs past it, and records which vehicle types stop there. */
export function buildLiveNetwork(
  routes: TransitRoute[],
  paths: Record<string, LatLng[]>,
  stops: Omit<LiveStop, 'serves'>[]
) {
  const lines: LiveLine[] = routes.map((route) => {
    const path = paths[route.id];
    const base = { path, cumKm: cumulativeKm(path) };
    return {
      routeId: route.id,
      code: route.code,
      vehicleType: route.vehicleType,
      name: route.name,
      ...base,
      stops: stops
        .map((s) => ({ stopId: s.id, ...projectOntoLine(base, s.coord) }))
        .filter((s) => s.offKm <= STOP_SNAP_KM)
        .map(({ stopId, km }) => ({ stopId, km }))
        .sort((a, b) => a.km - b.km),
    };
  });
  const liveStops: LiveStop[] = stops.map((s) => ({
    ...s,
    serves: [
      ...new Set(lines.filter((l) => l.stops.some((ls) => ls.stopId === s.id)).map((l) => l.vehicleType)),
    ],
  }));
  return { lines, stops: liveStops.filter((s) => s.serves.length > 0) };
}
