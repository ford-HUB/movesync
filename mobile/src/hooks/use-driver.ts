import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { DOCUMENT_UPLOADS_BY_TYPE } from '@/constants/driver-application';
import { useApiToken, useMyDriverApplication } from '@/hooks/use-driver-application';
import { startTripTracking, stopTripTracking } from '@/lib/gps-tracking';
import { toMobileType } from '@/lib/live-adapters';
import { getTrackedTripId } from '@/lib/location-queue';
import { getTrackingSocket } from '@/lib/tracking-socket';
import { driverService } from '@/services/driver-service';
import { useGpsStore } from '@/store/gps-store';
import type { DriverDocument, DriverVehicle, TripRecord } from '@/types/driver';
import type { OccupancyStatus } from '@/types/transit';
import type { DriverAssignment, ServerTrip } from '@/validators/live-schema';

export const driverKeys = {
  all: ['driver'] as const,
  assignment: () => [...driverKeys.all, 'assignment'] as const,
  subscription: () => [...driverKeys.all, 'subscription'] as const,
  activeTrip: () => [...driverKeys.all, 'active-trip'] as const,
  trips: () => [...driverKeys.all, 'trips'] as const,
};

const TYPE_LABEL = { jeepney: 'Jeepney', bus: 'Bus', uv_express: 'UV Express' } as const;
const DOCUMENT_STATUS_HINT = {
  pending_verification: 'Waiting for verification',
  verified: 'Verified by the administrator',
  invalid: 'Marked invalid — upload a new copy',
  correction_required: 'Correction requested',
} as const;
const STALE_FIX_MS = 30_000;
const WEAK_ACCURACY_M = 50;

const manilaDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(iso));
const manilaTime = (iso: string) =>
  new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

function toDriverVehicle(assignment: DriverAssignment): DriverVehicle | null {
  const vehicle = assignment.vehicle;
  if (!vehicle) return null;
  const type = toMobileType(vehicle.type);
  return {
    id: vehicle.id,
    type,
    name: `${TYPE_LABEL[type]} • ${vehicle.route?.code ?? vehicle.plateNumber}`,
    plateNumber: vehicle.plateNumber,
    model: `${vehicle.make} ${vehicle.model}`.trim(),
    capacity: vehicle.capacity,
    routeId: vehicle.route?.id ?? '',
    assignedRoute: vehicle.route?.name ?? 'No route assigned yet',
  };
}

export function toTripRecord(trip: ServerTrip): TripRecord {
  return {
    id: trip.id,
    date: manilaDate(trip.startedAt),
    startTime: manilaTime(trip.startedAt),
    durationMin: Math.round(trip.durationSeconds / 60),
    route: trip.route.name,
    finalOccupancyCount: trip.occupancyCount ?? null,
    capacity: trip.vehicle.capacity,
    finalOccupancy: trip.occupancy,
  };
}

function useSignedIn() {
  const { isLoaded, isSignedIn } = useAuth();
  return isLoaded && !!isSignedIn;
}

export function useDriverAssignment() {
  const token = useApiToken();
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: driverKeys.assignment(),
    queryFn: async () => driverService.getAssignment(await token()),
    enabled: signedIn,
    refetchInterval: 60_000,
  });
}

export function useDriverVehicle() {
  const assignment = useDriverAssignment();
  return { ...assignment, data: assignment.data ? toDriverVehicle(assignment.data) : undefined };
}

export function useMySubscription() {
  const token = useApiToken();
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: driverKeys.subscription(),
    queryFn: async () => driverService.getSubscription(await token()),
    enabled: signedIn,
  });
}

export function useDriverDocuments() {
  const application = useMyDriverApplication();
  const documents: DriverDocument[] | undefined = application.data
    ? application.data.documents.map((document) => ({
        id: document.type,
        title: document.label,
        hint: DOCUMENT_UPLOADS_BY_TYPE[document.type]?.hint
          ? `${DOCUMENT_STATUS_HINT[document.status]} · ${DOCUMENT_UPLOADS_BY_TYPE[document.type]!.hint}`
          : DOCUMENT_STATUS_HINT[document.status],
        uploaded: document.status !== 'invalid' && document.status !== 'correction_required',
      }))
    : application.data === null
      ? []
      : undefined;
  return { ...application, data: documents };
}

export function useTripHistory() {
  const token = useApiToken();
  const signedIn = useSignedIn();
  const query = useQuery({
    queryKey: driverKeys.trips(),
    queryFn: async () => driverService.getTripHistory(await token()),
    enabled: signedIn,
  });
  return { ...query, data: query.data?.items.filter((trip) => trip.status !== 'active').map(toTripRecord) };
}

export function useDriverTrip() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const signedIn = useSignedIn();
  const active = useQuery({
    queryKey: driverKeys.activeTrip(),
    queryFn: async () => driverService.getActiveTrip(await token()),
    enabled: signedIn,
    refetchInterval: 30_000,
  });
  const trip = active.data ?? null;

  useEffect(() => {
    if (!active.isSuccess) return;
    const tracked = getTrackedTripId();
    if (trip && tracked !== trip.id) void startTripTracking(trip.id).catch(() => undefined);
    if (!trip && tracked) void stopTripTracking();
  }, [active.isSuccess, trip]);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: driverKeys.activeTrip() });
    void queryClient.invalidateQueries({ queryKey: driverKeys.trips() });
  };

  const start = useMutation({
    mutationFn: async () => {
      const started = await driverService.startTrip(await token());
      await startTripTracking(started.id);
      return started;
    },
    onSuccess: (started) => {
      queryClient.setQueryData(driverKeys.activeTrip(), started);
      refresh();
    },
  });

  const occupancy = useMutation({
    mutationFn: async (input: { status: OccupancyStatus; count?: number }) =>
      driverService.updateOccupancy(await token(), trip!.id, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: driverKeys.activeTrip() });
      const previous = queryClient.getQueryData<ServerTrip | null>(driverKeys.activeTrip());
      if (previous) {
        const next: ServerTrip = { ...previous, occupancy: input.status, occupancyCount: input.count ?? null };
        queryClient.setQueryData(driverKeys.activeTrip(), next);
      }
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(driverKeys.activeTrip(), context.previous);
    },
    onSuccess: (updated) => queryClient.setQueryData(driverKeys.activeTrip(), updated),
  });

  const end = useMutation({
    mutationFn: async (input: { finalOccupancy?: OccupancyStatus; finalCount?: number } = {}) => {
      await stopTripTracking();
      return driverService.endTrip(await token(), trip!.id, input);
    },
    onSuccess: () => {
      queryClient.setQueryData(driverKeys.activeTrip(), null);
      refresh();
    },
  });

  return {
    query: active,
    trip,
    activeTrip: trip
      ? {
          id: trip.id,
          startedAt: new Date(trip.startedAt).getTime(),
          occupancy: trip.occupancy,
          occupancyCount: trip.occupancyCount ?? 0,
          hasCount: trip.occupancyCount !== null,
        }
      : null,
    start,
    occupancy,
    end,
  };
}

export type SignalLevel = { label: string; tone: 'success' | 'warning' | 'destructive' };

export function useGpsStatus(): { gps: SignalLevel; network: SignalLevel } {
  const state = useGpsStore();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const socket = getTrackingSocket();
    if (!socket) return;
    const patch = () => useGpsStore.getState().patch({ socketConnected: socket.connected });
    patch();
    socket.on('connect', patch);
    socket.on('disconnect', patch);
    return () => {
      socket.off('connect', patch);
      socket.off('disconnect', patch);
    };
  }, []);

  const gps: SignalLevel =
    state.permission === 'denied' || !state.servicesEnabled
      ? { label: 'Off', tone: 'destructive' }
      : !state.lastFixAt || now - state.lastFixAt > STALE_FIX_MS
        ? { label: 'Searching', tone: 'warning' }
        : state.lastAccuracy !== null && state.lastAccuracy > WEAK_ACCURACY_M
          ? { label: 'Weak', tone: 'warning' }
          : { label: 'Connected', tone: 'success' };
  const network: SignalLevel =
    state.queued > 0 || state.lastError
      ? { label: state.queued > 0 ? `Offline · ${state.queued} saved` : 'Poor', tone: 'destructive' }
      : state.socketConnected
        ? { label: 'Good', tone: 'success' }
        : { label: 'Connecting', tone: 'warning' };
  return { gps, network };
}
