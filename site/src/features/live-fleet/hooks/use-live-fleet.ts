"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { TRACKING_EVENTS, useTrackingSocket } from "@/lib/realtime/use-tracking-socket";
import { liveVehicleSchema, type LiveVehicle } from "@/lib/transit/transit-schemas";

import { trackingService } from "../services/tracking-service";

export const trackingKeys = {
  all: ["tracking"] as const,
  fleet: () => [...trackingKeys.all, "fleet"] as const,
  trip: (tripId: string) => [...trackingKeys.all, "trip", tripId] as const,
};

export function useLiveFleet() {
  const queryClient = useQueryClient();
  const fleet = useQuery({ queryKey: trackingKeys.fleet(), queryFn: trackingService.fleet, refetchInterval: 60_000 });

  const upsert = (payload: unknown) => {
    const parsed = liveVehicleSchema.safeParse(payload);
    if (!parsed.success) return;
    const vehicle = parsed.data;
    queryClient.setQueryData<LiveVehicle[]>(trackingKeys.fleet(), (current = []) => {
      const others = current.filter((item) => item.tripId !== vehicle.tripId);
      return vehicle.status === "active" ? [...others, vehicle] : others;
    });
  };

  const { connected } = useTrackingSocket({
    subscription: { fleet: true },
    onConnected: () => void queryClient.invalidateQueries({ queryKey: trackingKeys.fleet() }),
    handlers: {
      [TRACKING_EVENTS.locationUpdated]: upsert,
      [TRACKING_EVENTS.occupancyUpdated]: upsert,
      [TRACKING_EVENTS.trackingStatusChanged]: upsert,
      [TRACKING_EVENTS.routeDeviation]: upsert,
      [TRACKING_EVENTS.tripStatusChanged]: upsert,
      [TRACKING_EVENTS.etaUpdated]: (payload) => {
        const tripId = (payload as { tripId?: unknown }).tripId;
        if (typeof tripId === "string") void queryClient.invalidateQueries({ queryKey: trackingKeys.trip(tripId) });
      },
    },
  });

  return { fleet, connected };
}

export const useTripLive = (tripId: string | null) =>
  useQuery({
    queryKey: trackingKeys.trip(tripId ?? "none"),
    queryFn: () => trackingService.trip(tripId!),
    enabled: tripId !== null,
  });
