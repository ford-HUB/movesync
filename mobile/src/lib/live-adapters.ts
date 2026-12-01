import { cumulativeKm } from '@/lib/fleet-sim';
import { distanceKm } from '@/lib/geo';
import type { LiveLine, LiveStop, OccupancyStatus, TransitRoute, Vehicle, VehicleType } from '@/types/transit';
import type { NetworkLine, RouteDetail, ServerLiveVehicle, TripLiveDetail } from '@/validators/live-schema';

const TYPE_LABEL: Record<VehicleType, string> = { jeepney: 'Jeepney', bus: 'Bus', uv_express: 'UV Express' };
const BOARD_SCALE = 5;
const LEVEL_BY_STATUS: Record<OccupancyStatus, number> = { available: 2, nearly_full: 4, full: 5 };
const SAME_STOP_KM = 0.04;

export const toMobileType = (type: ServerLiveVehicle['type']): VehicleType => (type === 'modern_jeepney' ? 'jeepney' : type);

export function toTransitRoute(route: NetworkLine | RouteDetail): TransitRoute {
  return {
    id: route.id,
    fareType: route.vehicleType,
    name: route.name,
    code: route.code,
    vehicleType: toMobileType(route.vehicleType),
    origin: route.origin,
    destination: route.destination,
    direction: route.direction ?? route.destination,
    distanceKm: Math.round(route.distanceMeters / 100) / 10,
    stops: route.stops.map((stop) => ({ id: stop.id, name: stop.name, coord: { lat: stop.lat, lng: stop.lng } })),
  };
}

const minutes = (seconds: number | null | undefined) =>
  seconds === null || seconds === undefined ? 0 : Math.max(1, Math.round(seconds / 60));

export function toVehicle(live: ServerLiveVehicle, detail?: TripLiveDetail): Vehicle {
  const type = toMobileType(live.type);
  const occupancyLevel =
    live.occupancyCount !== null
      ? Math.min(BOARD_SCALE, Math.round((live.occupancyCount / Math.max(1, live.capacity)) * BOARD_SCALE))
      : LEVEL_BY_STATUS[live.occupancy];
  return {
    id: live.vehicleId,
    type,
    name: `${TYPE_LABEL[type]} ${live.routeCode}`,
    plateNumber: live.plateNumber,
    capacity: live.capacity,
    modelId: live.modelId,
    occupancyLevel,
    occupancy: live.occupancy,
    routeId: live.routeId,
    routeName: live.routeName,
    currentLocation: live.nextStopName ? `Near ${live.nextStopName}` : 'On route',
    coord: live.position ?? { lat: 0, lng: 0 },
    etaMin: minutes(live.etaToQueryStopSeconds ?? live.etaToNextStopSeconds),
    distanceKm: live.distanceFromQueryMeters === null ? 0 : Math.round(live.distanceFromQueryMeters / 100) / 10,
    driverName: live.driverName,
    lastUpdatedMin: live.lastRecordedAt ? Math.max(0, Math.round((Date.now() - new Date(live.lastRecordedAt).getTime()) / 60_000)) : 0,
    currentStopIndex: detail?.eta.currentStopSequence ?? 0,
    stopEtasMin: detail?.eta.stops.map((stop) => minutes(stop.etaSeconds)) ?? [],
    traveledPath: detail?.traveledPath ?? [],
  };
}

export function toNetwork(lines: NetworkLine[]): { lines: LiveLine[]; stops: LiveStop[] } {
  const stops: LiveStop[] = [];
  const canonical = new Map<string, string>();
  for (const line of lines) {
    for (const stop of line.stops) {
      const coord = { lat: stop.lat, lng: stop.lng };
      const match = stops.find((s) => s.name === stop.name && distanceKm(s.coord, coord) <= SAME_STOP_KM);
      const type = toMobileType(line.vehicleType);
      if (match) {
        canonical.set(stop.id, match.id);
        if (!match.serves.includes(type)) match.serves.push(type);
      } else {
        canonical.set(stop.id, stop.id);
        stops.push({ id: stop.id, name: stop.name, coord, serves: [type] });
      }
    }
  }
  return {
    stops,
    lines: lines.map((line) => ({
      routeId: line.id,
      code: line.code,
      vehicleType: toMobileType(line.vehicleType),
      name: line.name,
      path: line.path,
      cumKm: cumulativeKm(line.path),
      stops: line.stops.map((stop) => ({ stopId: canonical.get(stop.id) ?? stop.id, km: stop.distanceAlongMeters / 1000 })),
    })),
  };
}
