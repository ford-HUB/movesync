// Mock-backed until the NestJS transit endpoints exist; keep signatures when swapping to api-client.
import { buildLiveNetwork } from '@/lib/fleet-sim';
import { distanceKm, pathLengthKm } from '@/lib/geo';
import { estimateFare } from '@/mocks/fares';
import { FLEET_SEEDS, LIVE_LINE_PATHS, LIVE_ROUTES, LIVE_STOPS, LIVE_VEHICLES } from '@/mocks/live-fleet';
import { MOCK_PLACES, MOCK_SAVED_PLACES, POPULAR_PLACE_IDS } from '@/mocks/places';
import { MOCK_NEARBY_STOPS, MOCK_ROUTES, MOCK_USER_LOCATION } from '@/mocks/routes';
import { planTrip } from '@/mocks/trip-planner';
import { MOCK_VEHICLES } from '@/mocks/vehicles';
import { mockResponse } from '@/services/mock-latency';
import type {
  LatLng,
  LiveFleet,
  SavedPlace,
  SavedPlaceInput,
  OccupancyStatus,
  Place,
  RouteSummary,
  TransitRoute,
  Vehicle,
  VehicleType,
} from '@/types/transit';

export type VehicleSearchParams = {
  query?: string;
  type?: VehicleType | 'all';
  routeId?: string;
  occupancy?: OccupancyStatus;
  sort?: 'nearest' | 'eta';
};

const RIDER_ROUTES = MOCK_ROUTES.filter((r) => r.id !== 'r-opao-mandaue');
const PIN_SNAP_KM = 0.15;

function summarize(route: TransitRoute): RouteSummary {
  const hops = route.stops.slice(1).map((s, i) => distanceKm(route.stops[i].coord, s.coord));
  return {
    ...route,
    activeVehicles: MOCK_VEHICLES.filter((v) => v.routeId === route.id).length,
    fare: {
      min: estimateFare(route.vehicleType, Math.min(...hops)),
      max: estimateFare(route.vehicleType, pathLengthKm(route.stops.map((s) => s.coord))),
    },
  };
}

// In-memory so edits survive refetches until the app reloads.
let savedPlaces: SavedPlace[] = [...MOCK_SAVED_PLACES];

export const transitService = {
  getUserLocation: () => mockResponse(MOCK_USER_LOCATION, 0),

  getNearbyVehicles: () =>
    mockResponse([...MOCK_VEHICLES].sort((a, b) => a.distanceKm - b.distanceKm)),

  // Server: Socket.IO fleet feed + PostGIS route geometry. The mock moves vehicles client-side instead.
  getLiveFleet: () =>
    mockResponse<LiveFleet>({
      ...buildLiveNetwork(LIVE_ROUTES, LIVE_LINE_PATHS, LIVE_STOPS),
      seeds: FLEET_SEEDS,
      vehicles: LIVE_VEHICLES,
    }),

  searchVehicles: ({ query, type = 'all', routeId, sort = 'nearest' }: VehicleSearchParams) => {
    const q = query?.trim().toLowerCase() ?? '';
    const routeName = (id: string) => MOCK_ROUTES.find((r) => r.id === id)?.name ?? '';
    const results = MOCK_VEHICLES.filter(
      (v) =>
        (type === 'all' || v.type === type) &&
        (!routeId || v.routeId === routeId) &&
        (!q ||
          v.name.toLowerCase().includes(q) ||
          routeName(v.routeId).toLowerCase().includes(q) ||
          v.currentLocation.toLowerCase().includes(q))
    ).sort((a, b) => (sort === 'eta' ? a.etaMin - b.etaMin : a.distanceKm - b.distanceKm));
    return mockResponse(results);
  },

  getVehicle: (id: string) => {
    const vehicle = MOCK_VEHICLES.find((v) => v.id === id);
    if (!vehicle) return Promise.reject(new Error('Vehicle not found'));
    return mockResponse<Vehicle>(vehicle);
  },

  getRoutes: () => mockResponse(RIDER_ROUTES),

  getRouteSummary: (id: string) => {
    const route = RIDER_ROUTES.find((r) => r.id === id);
    if (!route) return Promise.reject(new Error('Route not found'));
    return mockResponse(summarize(route));
  },

  getRoute: (id: string) => {
    const route = MOCK_ROUTES.find((r) => r.id === id);
    if (!route) return Promise.reject(new Error('Route not found'));
    return mockResponse<TransitRoute>(route);
  },

  getNearbyStops: () => mockResponse(MOCK_NEARBY_STOPS),

  searchPlaces: (query: string) => {
    const q = query.trim().toLowerCase();
    const results = q
      ? MOCK_PLACES.filter((p) => p.name.toLowerCase().includes(q) || p.area.toLowerCase().includes(q))
      : POPULAR_PLACE_IDS.map((id) => MOCK_PLACES.find((p) => p.id === id)!);
    return mockResponse(results, 150);
  },

  getSavedPlaces: () => mockResponse([...savedPlaces]),

  // Server: POST /api/v1/saved-places (new) or PATCH /api/v1/saved-places/:id.
  saveSavedPlace: (input: SavedPlaceInput) => {
    const saved: SavedPlace = { ...input, id: input.id ?? `saved-${Date.now()}` };
    savedPlaces = input.id ? savedPlaces.map((p) => (p.id === input.id ? saved : p)) : [...savedPlaces, saved];
    return mockResponse(saved, 500);
  },

  // Server: DELETE /api/v1/saved-places/:id.
  removeSavedPlace: (id: string) => {
    savedPlaces = savedPlaces.filter((p) => p.id !== id);
    return mockResponse(id, 400);
  },

  /** Names a dropped pin after the closest known place. */
  reverseGeocode: (coord: LatLng) => {
    const nearest = [...MOCK_PLACES].sort((a, b) => distanceKm(coord, a.coord) - distanceKm(coord, b.coord))[0];
    const exact = distanceKm(coord, nearest.coord) <= PIN_SNAP_KM;
    return mockResponse<Place>(
      {
        id: `pin:${coord.lat.toFixed(5)},${coord.lng.toFixed(5)}`,
        name: exact ? nearest.name : `Near ${nearest.name}`,
        area: nearest.area,
        coord,
      },
      200
    );
  },

  planTrip: (from: Place, to: Place) => mockResponse(planTrip(RIDER_ROUTES, from, to), 600),
};
