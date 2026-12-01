import { io, type Socket } from 'socket.io-client';

import { env } from '@/config/env';
import { getSessionToken } from '@/lib/session-token';

export const TRACKING_EVENTS = {
  locationUpdated: 'vehicle:location-updated',
  occupancyUpdated: 'vehicle:occupancy-updated',
  tripStatusChanged: 'trip:status-changed',
  etaUpdated: 'trip:eta-updated',
  trackingStatusChanged: 'tracking:status-changed',
  routeDeviation: 'trip:route-deviation',
} as const;

export type TrackingEventName = (typeof TRACKING_EVENTS)[keyof typeof TRACKING_EVENTS];

let socket: Socket | null = null;
let fleetSubscribers = 0;

export function getTrackingSocket(): Socket | null {
  if (!env.apiOrigin) return null;
  if (!socket) {
    socket = io(`${new URL(env.apiOrigin).origin}/tracking`, {
      transports: ['websocket'],
      auth: (cb) => {
        void getSessionToken().then((token) => cb({ token }));
      },
    });
    socket.on('connect', () => {
      if (fleetSubscribers > 0) socket?.emit('fleet:subscribe');
    });
  }
  return socket;
}

export function subscribeFleet(): () => void {
  const current = getTrackingSocket();
  fleetSubscribers += 1;
  if (current?.connected && fleetSubscribers === 1) current.emit('fleet:subscribe');
  return () => {
    fleetSubscribers = Math.max(0, fleetSubscribers - 1);
    if (fleetSubscribers === 0) current?.emit('fleet:unsubscribe');
  };
}

export function disconnectTrackingSocket() {
  socket?.disconnect();
  socket = null;
  fleetSubscribers = 0;
}
