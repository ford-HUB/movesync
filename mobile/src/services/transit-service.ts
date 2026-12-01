import * as Location from 'expo-location';
import { z } from 'zod';

import { env } from '@/config/env';
import { estimateFare, setFareTable } from '@/lib/fares';
import { distanceKm, pathLengthKm } from '@/lib/geo';
import { toTransitRoute, toVehicle } from '@/lib/live-adapters';
import { planTrip } from '@/lib/trip-planner';
import { apiRequest } from '@/services/api-client';
import { useSettingsStore } from '@/store/settings-store';
import type {
  LatLng,
  NearbyStop,
  OccupancyStatus,
  Place,
  RouteSummary,
  SavedPlace,
  SavedPlaceInput,
  TransitRoute,
  Vehicle,
  VehicleType,
} from '@/types/transit';
import {
  liveVehicleSchema,
  nearbyStopSchema,
  networkLineSchema,
  routeDetailSchema,
  savedPlaceServerSchema,
  tripLiveDetailSchema,
} from '@/validators/live-schema';

export type VehicleSearchParams = {
  query?: string;
  type?: VehicleType | 'all';
  routeId?: string;
  occupancy?: OccupancyStatus;
  sort?: 'nearest' | 'eta';
  near?: LatLng;
};

export const CEBU_CENTER: LatLng = { lat: 10.3157, lng: 123.8854 };
const SERVICE_BBOX = '123.75,10.15,124.10,10.55';
const SEARCH_RADIUS_METERS = 20_000;
const FARES_TTL_MS = 10 * 60_000;

const fareTableSchema = z.object({
  discountPercent: z.number(),
  fares: z.array(
    z.object({
      vehicleType: z.enum(['jeepney', 'modern_jeepney', 'bus', 'uv_express']),
      baseFareCentavos: z.number(),
      baseKm: z.number(),
      perKmCentavos: z.number(),
    })
  ),
});

let faresLoadedAt = 0;

async function ensureFares(token: string) {
  if (Date.now() - faresLoadedAt < FARES_TTL_MS) return;
  try {
    setFareTable(fareTableSchema.parse(await apiRequest('/fares', { token })));
    faresLoadedAt = Date.now();
  } catch {
    faresLoadedAt = 0;
  }
}

const query = (params: Record<string, string | number | undefined>) => {
  const entries = Object.entries(params).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '');
  return entries.length ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}` : '';
};

function summarize(route: TransitRoute, activeVehicles: number): RouteSummary {
  const hops = route.stops.slice(1).map((s, i) => distanceKm(route.stops[i].coord, s.coord));
  return {
    ...route,
    activeVehicles,
    fare: {
      min: estimateFare(route.fareType ?? route.vehicleType, hops.length ? Math.min(...hops) : 0),
      max: estimateFare(route.fareType ?? route.vehicleType, pathLengthKm(route.stops.map((s) => s.coord))),
    },
  };
}

const savedPlaceFromServer = (place: z.infer<typeof savedPlaceServerSchema>): SavedPlace => ({
  id: place.id,
  label: place.label,
  kind: place.kind,
  place: { id: `saved:${place.id}`, name: place.name, area: place.area, coord: { lat: place.lat, lng: place.lng } },
});

const geocodeFeatureSchema = z.object({
  properties: z.object({
    mapbox_id: z.string(),
    name: z.string(),
    place_formatted: z.string().optional(),
    coordinates: z.object({ latitude: z.number(), longitude: z.number() }),
  }),
});
const geocodeSchema = z.object({ features: z.array(geocodeFeatureSchema) });

async function geocode(path: string, params: Record<string, string>): Promise<Place[]> {
  if (!env.mapboxPublicKey) return [];
  const search = new URLSearchParams({ ...params, country: 'ph', language: 'en', access_token: env.mapboxPublicKey });
  const response = await fetch(`https://api.mapbox.com/search/geocode/v6/${path}?${search.toString()}`);
  if (!response.ok) throw new Error('Place search is unavailable right now.');
  const parsed = geocodeSchema.parse(await response.json());
  return parsed.features.map(({ properties }) => ({
    id: properties.mapbox_id,
    name: properties.name,
    area: properties.place_formatted ?? '',
    coord: { lat: properties.coordinates.latitude, lng: properties.coordinates.longitude },
  }));
}

export const transitService = {
  getUserLocation: async (): Promise<LatLng> => {
    if (!useSettingsStore.getState().locationServices) return CEBU_CENTER;
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return CEBU_CENTER;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    const fix = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { lat: fix.coords.latitude, lng: fix.coords.longitude };
  },

  getNetwork: async (token: string) => z.array(networkLineSchema).parse(await apiRequest('/routes/network', { token })),

  getLiveVehicles: async (token: string, near?: LatLng) =>
    z
      .array(liveVehicleSchema)
      .parse(
        await apiRequest(
          near ? `/tracking/vehicles${query({ lat: near.lat, lng: near.lng, radius: SEARCH_RADIUS_METERS })}` : '/tracking/fleet',
          { token }
        )
      ),

  searchVehicles: async (token: string, { query: text, type = 'all', routeId, occupancy, sort = 'nearest', near }: VehicleSearchParams) => {
    const live = z.array(liveVehicleSchema).parse(
      await apiRequest(
        `/tracking/vehicles${query({
          lat: near?.lat,
          lng: near?.lng,
          radius: near ? SEARCH_RADIUS_METERS : undefined,
          query: text?.trim(),
          routeId,
          occupancy,
          sort,
        })}`,
        { token }
      )
    );
    return live.map((vehicle) => toVehicle(vehicle)).filter((vehicle) => type === 'all' || vehicle.type === type);
  },

  getVehicle: async (token: string, id: string, near?: LatLng): Promise<Vehicle> => {
    const detail = tripLiveDetailSchema.parse(
      await apiRequest(`/tracking/vehicles/${id}${query({ lat: near?.lat, lng: near?.lng })}`, { token })
    );
    return toVehicle(detail.vehicle, detail);
  },

  getVehicleLive: async (token: string, id: string, near?: LatLng) =>
    tripLiveDetailSchema.parse(await apiRequest(`/tracking/vehicles/${id}${query({ lat: near?.lat, lng: near?.lng })}`, { token })),

  getRoutes: async (token: string) => (await transitService.getNetwork(token)).map(toTransitRoute),

  getRoute: async (token: string, id: string) => toTransitRoute(routeDetailSchema.parse(await apiRequest(`/routes/${id}`, { token }))),

  getRouteSummary: async (token: string, id: string) => {
    await ensureFares(token);
    const [route, fleet] = await Promise.all([
      transitService.getRoute(token, id),
      z.array(liveVehicleSchema).parse(await apiRequest(`/tracking/fleet${query({ routeId: id })}`, { token })),
    ]);
    return summarize(route, fleet.length);
  },

  getNearbyStops: async (token: string, near: LatLng): Promise<NearbyStop[]> => {
    const rows = z
      .array(nearbyStopSchema)
      .parse(await apiRequest(`/routes/stops/nearby${query({ lat: near.lat, lng: near.lng, radius: 2000, limit: 30 })}`, { token }));
    const seen = new Set<string>();
    return rows
      .filter((row) => {
        const key = `${row.name}:${row.lat.toFixed(4)}:${row.lng.toFixed(4)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((row) => ({ id: row.id, name: row.name, distanceKm: Math.round(row.distanceMeters / 100) / 10, coord: { lat: row.lat, lng: row.lng } }));
  },

  searchPlaces: (text: string, near?: LatLng) => {
    const q = text.trim();
    if (q.length < 2) return Promise.resolve<Place[]>([]);
    const proximity = near ?? CEBU_CENTER;
    return geocode('forward', { q, bbox: SERVICE_BBOX, proximity: `${proximity.lng},${proximity.lat}`, limit: '8' });
  },

  reverseGeocode: async (coord: LatLng): Promise<Place> => {
    const [best] = await geocode('reverse', { longitude: String(coord.lng), latitude: String(coord.lat), limit: '1' });
    return {
      id: `pin:${coord.lat.toFixed(5)},${coord.lng.toFixed(5)}`,
      name: best?.name ?? 'Dropped pin',
      area: best?.area ?? '',
      coord,
    };
  },

  getSavedPlaces: async (token: string) =>
    z.array(savedPlaceServerSchema).parse(await apiRequest('/saved-places', { token })).map(savedPlaceFromServer),

  saveSavedPlace: async (token: string, input: SavedPlaceInput) => {
    const body = {
      label: input.label,
      kind: input.kind,
      name: input.place.name,
      area: input.place.area,
      lat: input.place.coord.lat,
      lng: input.place.coord.lng,
    };
    const saved = await apiRequest(input.id ? `/saved-places/${input.id}` : '/saved-places', {
      method: input.id ? 'PUT' : 'POST',
      body,
      token,
    });
    return savedPlaceFromServer(savedPlaceServerSchema.parse(saved));
  },

  removeSavedPlace: async (token: string, id: string) => {
    await apiRequest(`/saved-places/${id}`, { method: 'DELETE', token });
    return id;
  },

  planTrip: async (token: string, from: Place, to: Place) => {
    await ensureFares(token);
    const [routes, live] = await Promise.all([transitService.getRoutes(token), transitService.getLiveVehicles(token)]);
    return planTrip(routes, from, to, live.map((vehicle) => toVehicle(vehicle)));
  },
};
