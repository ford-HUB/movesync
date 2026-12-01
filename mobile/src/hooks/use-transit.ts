import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useApiToken } from '@/hooks/use-driver-application';
import { CLOCK_ORIGIN_MS } from '@/lib/live-clock';
import { toNetwork, toVehicle } from '@/lib/live-adapters';
import { getTrackingSocket, subscribeFleet, TRACKING_EVENTS } from '@/lib/tracking-socket';
import { transitService, type VehicleSearchParams } from '@/services/transit-service';
import type { FleetSeed, LatLng, LiveFleet, Place, SavedPlaceInput, TripEndpoint } from '@/types/transit';
import { liveVehicleSchema, type ServerLiveVehicle } from '@/validators/live-schema';

export const transitKeys = {
  all: ['transit'] as const,
  userLocation: () => [...transitKeys.all, 'user-location'] as const,
  network: () => [...transitKeys.all, 'network'] as const,
  live: (near: LatLng | undefined) => [...transitKeys.all, 'live', near?.lat, near?.lng] as const,
  nearby: (near: LatLng | undefined) => [...transitKeys.all, 'nearby', near?.lat, near?.lng] as const,
  search: (params: VehicleSearchParams) => [...transitKeys.all, 'search', params] as const,
  vehicle: (id: string) => [...transitKeys.all, 'vehicle', id] as const,
  routes: () => [...transitKeys.all, 'routes'] as const,
  route: (id: string) => [...transitKeys.all, 'route', id] as const,
  nearbyStops: (near: LatLng | undefined) => [...transitKeys.all, 'nearby-stops', near?.lat, near?.lng] as const,
  routeSummary: (id: string) => [...transitKeys.all, 'route-summary', id] as const,
  places: (query: string) => [...transitKeys.all, 'places', query] as const,
  savedPlaces: () => [...transitKeys.all, 'saved-places'] as const,
  reverseGeocode: (coord: LatLng | undefined) => [...transitKeys.all, 'reverse-geocode', coord?.lat, coord?.lng] as const,
  tripPlan: (from: Place | undefined, to: Place | undefined) =>
    [...transitKeys.all, 'trip-plan', from?.id, from?.coord, to?.id, to?.coord] as const,
};

const MAX_EXTRAPOLATION_MS = 30_000;
const REFRESH_AFTER_EVENT_MS = 8_000;

function useSignedIn() {
  const { isLoaded, isSignedIn } = useAuth();
  return isLoaded && !!isSignedIn;
}

export const useUserLocation = () =>
  useQuery({ queryKey: transitKeys.userLocation(), queryFn: transitService.getUserLocation, staleTime: 30_000 });

function seedOf(vehicle: ServerLiveVehicle): FleetSeed | null {
  if (vehicle.alongMeters === null) return null;
  const recordedAt = vehicle.lastRecordedAt ? new Date(vehicle.lastRecordedAt).getTime() : Date.now();
  const moving = vehicle.trackingStatus === 'live' && Date.now() - recordedAt < MAX_EXTRAPOLATION_MS;
  const speedKph = moving ? Math.min(60, Math.max(0, (vehicle.speedMps ?? 0) * 3.6)) : 0;
  return {
    vehicleId: vehicle.vehicleId,
    routeId: vehicle.routeId,
    startKm: vehicle.alongMeters / 1000 - (speedKph * (recordedAt - CLOCK_ORIGIN_MS)) / 3_600_000,
    speedKph,
  };
}

export function useLiveVehicleFeed(near?: LatLng) {
  const token = useApiToken();
  const signedIn = useSignedIn();
  const queryClient = useQueryClient();
  const key = transitKeys.live(near);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const query = useQuery({
    queryKey: key,
    queryFn: async () => transitService.getLiveVehicles(await token(), near),
    enabled: signedIn,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!signedIn) return;
    const socket = getTrackingSocket();
    if (!socket) return;
    const unsubscribe = subscribeFleet();
    const patch = (payload: unknown) => {
      const parsed = liveVehicleSchema.safeParse(payload);
      if (!parsed.success) return;
      const next = parsed.data;
      queryClient.setQueryData<ServerLiveVehicle[]>(key, (current = []) => {
        const previous = current.find((item) => item.tripId === next.tripId);
        const others = current.filter((item) => item.tripId !== next.tripId);
        if (next.status !== 'active') return others;
        return [
          ...others,
          previous
            ? {
                ...next,
                distanceFromQueryMeters: previous.distanceFromQueryMeters,
                etaToQueryStopSeconds: previous.etaToQueryStopSeconds,
                queryStopName: previous.queryStopName,
              }
            : next,
        ];
      });
      if (!refreshTimer.current) {
        refreshTimer.current = setTimeout(() => {
          refreshTimer.current = null;
          void queryClient.invalidateQueries({ queryKey: key });
        }, REFRESH_AFTER_EVENT_MS);
      }
    };
    const refetch = () => void queryClient.invalidateQueries({ queryKey: key });
    const events = [
      TRACKING_EVENTS.locationUpdated,
      TRACKING_EVENTS.occupancyUpdated,
      TRACKING_EVENTS.tripStatusChanged,
      TRACKING_EVENTS.trackingStatusChanged,
      TRACKING_EVENTS.routeDeviation,
    ];
    for (const event of events) socket.on(event, patch);
    socket.on('connect', refetch);
    return () => {
      for (const event of events) socket.off(event, patch);
      socket.off('connect', refetch);
      unsubscribe();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key is derived from near
  }, [signedIn, near?.lat, near?.lng, queryClient]);

  return query;
}

export function useLiveFleet(near?: LatLng): { data: LiveFleet | undefined; isLoading: boolean; error: unknown } {
  const token = useApiToken();
  const signedIn = useSignedIn();
  const network = useQuery({
    queryKey: transitKeys.network(),
    queryFn: async () => toNetwork(await transitService.getNetwork(await token())),
    enabled: signedIn,
    staleTime: 5 * 60_000,
  });
  const live = useLiveVehicleFeed(near);
  const data: LiveFleet | undefined =
    network.data && live.data
      ? {
          lines: network.data.lines,
          stops: network.data.stops,
          seeds: live.data.map(seedOf).filter((seed): seed is FleetSeed => seed !== null),
          vehicles: live.data.map((vehicle) => toVehicle(vehicle)),
        }
      : undefined;
  return { data, isLoading: network.isLoading || live.isLoading, error: network.error ?? live.error };
}

export function useNearbyVehicles(near?: LatLng) {
  const live = useLiveVehicleFeed(near);
  return {
    ...live,
    data: live.data
      ?.map((vehicle) => toVehicle(vehicle))
      .filter((vehicle) => vehicle.coord.lat !== 0)
      .sort((a, b) => a.distanceKm - b.distanceKm),
  };
}

export function useVehicleSearch(params: VehicleSearchParams) {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.search(params),
    queryFn: async () => transitService.searchVehicles(await token(), params),
    enabled: signedIn,
    placeholderData: (previous) => previous,
  });
}

export function useVehicle(id: string | undefined, near?: LatLng) {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const signedIn = useSignedIn();
  const query = useQuery({
    queryKey: transitKeys.vehicle(id ?? ''),
    queryFn: async () => transitService.getVehicle(await token(), id!, near),
    enabled: !!id && signedIn,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (!id || !signedIn) return;
    const socket = getTrackingSocket();
    if (!socket) return;
    socket.emit('tracking:subscribe', { vehicleId: id });
    const refresh = (payload: unknown) => {
      if ((payload as { vehicleId?: unknown }).vehicleId === id) {
        void queryClient.invalidateQueries({ queryKey: transitKeys.vehicle(id) });
      }
    };
    socket.on(TRACKING_EVENTS.etaUpdated, refresh);
    socket.on(TRACKING_EVENTS.occupancyUpdated, refresh);
    socket.on(TRACKING_EVENTS.tripStatusChanged, refresh);
    return () => {
      socket.off(TRACKING_EVENTS.etaUpdated, refresh);
      socket.off(TRACKING_EVENTS.occupancyUpdated, refresh);
      socket.off(TRACKING_EVENTS.tripStatusChanged, refresh);
      socket.emit('tracking:unsubscribe', { vehicleId: id });
    };
  }, [id, signedIn, queryClient]);

  return query;
}

export function useVehicleLive(id: string | undefined, near?: LatLng) {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: [...transitKeys.vehicle(id ?? ''), 'live'],
    queryFn: async () => transitService.getVehicleLive(await token(), id!, near),
    enabled: !!id && signedIn,
    refetchInterval: 10_000,
  });
}

export function useRoutes() {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.routes(),
    queryFn: async () => transitService.getRoutes(await token()),
    enabled: signedIn,
  });
}

export function useTransitRoute(id: string | undefined) {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.route(id ?? ''),
    queryFn: async () => transitService.getRoute(await token(), id!),
    enabled: !!id && signedIn,
  });
}

export function useNearbyStops() {
  const signedIn = useSignedIn();
  const token = useApiToken();
  const { data: me } = useUserLocation();
  return useQuery({
    queryKey: transitKeys.nearbyStops(me),
    queryFn: async () => transitService.getNearbyStops(await token(), me!),
    enabled: !!me && signedIn,
  });
}

export function useRouteSummary(id: string | undefined) {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.routeSummary(id ?? ''),
    queryFn: async () => transitService.getRouteSummary(await token(), id!),
    enabled: !!id && signedIn,
  });
}

export function usePlaceSearch(query: string) {
  const { data: me } = useUserLocation();
  return useQuery({
    queryKey: transitKeys.places(query.trim().toLowerCase()),
    queryFn: () => transitService.searchPlaces(query, me),
    placeholderData: (previous) => previous,
  });
}

export function useSavedPlaces() {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.savedPlaces(),
    queryFn: async () => transitService.getSavedPlaces(await token()),
    enabled: signedIn,
  });
}

export function useSaveSavedPlace() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SavedPlaceInput) => transitService.saveSavedPlace(await token(), input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transitKeys.savedPlaces() }),
  });
}

export function useRemoveSavedPlace() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => transitService.removeSavedPlace(await token(), id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transitKeys.savedPlaces() }),
  });
}

export const useReverseGeocode = (coord: LatLng | undefined) =>
  useQuery({
    queryKey: transitKeys.reverseGeocode(coord),
    queryFn: () => transitService.reverseGeocode(coord!),
    enabled: !!coord,
  });

export const CURRENT_LOCATION_NAME = 'Your location';

export function useResolvedEndpoint(endpoint: TripEndpoint | null): Place | undefined {
  const { data: me } = useUserLocation();
  if (endpoint === null) return undefined;
  if (endpoint !== 'current') return endpoint;
  return me ? { id: 'current', name: CURRENT_LOCATION_NAME, area: 'GPS', coord: me } : undefined;
}

export function useTripPlan(from: Place | undefined, to: Place | undefined) {
  const signedIn = useSignedIn();
  const token = useApiToken();
  return useQuery({
    queryKey: transitKeys.tripPlan(from, to),
    queryFn: async () => transitService.planTrip(await token(), from!, to!),
    enabled: !!from && !!to && signedIn,
  });
}
