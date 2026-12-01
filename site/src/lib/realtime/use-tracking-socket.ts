"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import { env } from "@/config/env";

export const TRACKING_EVENTS = {
  locationUpdated: "vehicle:location-updated",
  occupancyUpdated: "vehicle:occupancy-updated",
  tripStatusChanged: "trip:status-changed",
  etaUpdated: "trip:eta-updated",
  trackingStatusChanged: "tracking:status-changed",
  routeDeviation: "trip:route-deviation",
} as const;

export type TrackingEventName = (typeof TRACKING_EVENTS)[keyof typeof TRACKING_EVENTS];

type Handlers = Partial<Record<TrackingEventName, (payload: unknown) => void>>;

export type TrackingSubscription = { fleet?: boolean; routeId?: string; tripId?: string; vehicleId?: string };

type Options = {
  handlers: Handlers;
  subscription: TrackingSubscription;
  onConnected?: () => void;
  enabled?: boolean;
};

export function useTrackingSocket({ handlers, subscription, onConnected, enabled = true }: Options) {
  const { getToken } = useAuth();
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);
  const onConnectedRef = useRef(onConnected);

  useEffect(() => {
    handlersRef.current = handlers;
    onConnectedRef.current = onConnected;
  });

  const { fleet, routeId, tripId, vehicleId } = subscription;

  useEffect(() => {
    if (!enabled || !env.apiUrl) return;
    const socket = io(`${new URL(env.apiUrl).origin}/tracking`, {
      transports: ["websocket"],
      auth: (cb) => {
        void getToken().then((token) => cb({ token }));
      },
    });

    socket.on("connect", () => {
      setConnected(true);
      if (fleet) socket.emit("fleet:subscribe");
      if (routeId || tripId || vehicleId) socket.emit("tracking:subscribe", { routeId, tripId, vehicleId });
      onConnectedRef.current?.();
    });
    socket.on("disconnect", () => setConnected(false));
    for (const event of Object.values(TRACKING_EVENTS)) {
      socket.on(event, (payload: unknown) => handlersRef.current[event]?.(payload));
    }

    return () => {
      socket.disconnect();
    };
  }, [enabled, fleet, routeId, tripId, vehicleId, getToken]);

  return { connected };
}
