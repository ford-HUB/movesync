import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { transitService, type VehicleSearchParams } from '@/services/transit-service';
import type { LatLng, Place, SavedPlaceInput, TripEndpoint } from '@/types/transit';

export const transitKeys = {
  all: ['transit'] as const,
  userLocation: () => [...transitKeys.all, 'user-location'] as const,
  nearby: () => [...transitKeys.all, 'nearby'] as const,
  liveFleet: () => [...transitKeys.all, 'live-fleet'] as const,
  search: (params: VehicleSearchParams) => [...transitKeys.all, 'search', params] as const,
  vehicle: (id: string) => [...transitKeys.all, 'vehicle', id] as const,
  routes: () => [...transitKeys.all, 'routes'] as const,
  route: (id: string) => [...transitKeys.all, 'route', id] as const,
  nearbyStops: () => [...transitKeys.all, 'nearby-stops'] as const,
  routeSummary: (id: string) => [...transitKeys.all, 'route-summary', id] as const,
  places: (query: string) => [...transitKeys.all, 'places', query] as const,
  savedPlaces: () => [...transitKeys.all, 'saved-places'] as const,
  reverseGeocode: (coord: LatLng | undefined) =>
    [...transitKeys.all, 'reverse-geocode', coord?.lat, coord?.lng] as const,
  tripPlan: (from: Place | undefined, to: Place | undefined) =>
    [...transitKeys.all, 'trip-plan', from?.id, from?.coord, to?.id, to?.coord] as const,
};

export const useUserLocation = () =>
  useQuery({ queryKey: transitKeys.userLocation(), queryFn: transitService.getUserLocation });

export const useNearbyVehicles = () =>
  useQuery({ queryKey: transitKeys.nearby(), queryFn: transitService.getNearbyVehicles });

export const useLiveFleet = () =>
  useQuery({ queryKey: transitKeys.liveFleet(), queryFn: transitService.getLiveFleet, staleTime: Infinity });

export const useVehicleSearch = (params: VehicleSearchParams) =>
  useQuery({
    queryKey: transitKeys.search(params),
    queryFn: () => transitService.searchVehicles(params),
    placeholderData: (previous) => previous,
  });

export const useVehicle = (id: string | undefined) =>
  useQuery({
    queryKey: transitKeys.vehicle(id ?? ''),
    queryFn: () => transitService.getVehicle(id!),
    enabled: !!id,
  });

export const useRoutes = () =>
  useQuery({ queryKey: transitKeys.routes(), queryFn: transitService.getRoutes });

export const useTransitRoute = (id: string | undefined) =>
  useQuery({
    queryKey: transitKeys.route(id ?? ''),
    queryFn: () => transitService.getRoute(id!),
    enabled: !!id,
  });

export const useNearbyStops = () =>
  useQuery({ queryKey: transitKeys.nearbyStops(), queryFn: transitService.getNearbyStops });

export const useRouteSummary = (id: string | undefined) =>
  useQuery({
    queryKey: transitKeys.routeSummary(id ?? ''),
    queryFn: () => transitService.getRouteSummary(id!),
    enabled: !!id,
  });

export const usePlaceSearch = (query: string) =>
  useQuery({
    queryKey: transitKeys.places(query.trim().toLowerCase()),
    queryFn: () => transitService.searchPlaces(query),
    placeholderData: (previous) => previous,
  });

export const useSavedPlaces = () =>
  useQuery({ queryKey: transitKeys.savedPlaces(), queryFn: transitService.getSavedPlaces });

export function useSaveSavedPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SavedPlaceInput) => transitService.saveSavedPlace(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transitKeys.savedPlaces() }),
  });
}

export function useRemoveSavedPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transitService.removeSavedPlace(id),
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

/** Turns 'current' into a Place at the rider's GPS position. */
export function useResolvedEndpoint(endpoint: TripEndpoint | null): Place | undefined {
  const { data: me } = useUserLocation();
  if (endpoint === null) return undefined;
  if (endpoint !== 'current') return endpoint;
  return me ? { id: 'current', name: CURRENT_LOCATION_NAME, area: 'GPS', coord: me } : undefined;
}

export const useTripPlan = (from: Place | undefined, to: Place | undefined) =>
  useQuery({
    queryKey: transitKeys.tripPlan(from, to),
    queryFn: () => transitService.planTrip(from!, to!),
    enabled: !!from && !!to,
  });
