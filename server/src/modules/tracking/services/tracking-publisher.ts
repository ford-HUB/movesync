import { Injectable } from '@nestjs/common';
import type { Namespace } from 'socket.io';

export const TRACKING_EVENTS = {
    locationUpdated: 'vehicle:location-updated',
    occupancyUpdated: 'vehicle:occupancy-updated',
    tripStatusChanged: 'trip:status-changed',
    etaUpdated: 'trip:eta-updated',
    trackingStatusChanged: 'tracking:status-changed',
    routeDeviation: 'trip:route-deviation',
} as const;

export type TrackingEvent =
    | (typeof TRACKING_EVENTS)[keyof typeof TRACKING_EVENTS]
    | 'notification:created';

export const trackingRooms = {
    fleet: 'fleet',
    route: (id: string) => `route:${id}`,
    trip: (id: string) => `trip:${id}`,
    vehicle: (id: string) => `vehicle:${id}`,
    user: (id: string) => `user:${id}`,
};

@Injectable()
export class TrackingPublisher {
    private server: Namespace | null = null;

    bind(server: Namespace): void {
        this.server = server;
    }

    publish(event: TrackingEvent, payload: unknown, rooms: string[]): void {
        if (!this.server || rooms.length === 0) return;
        this.server.to(rooms).emit(event, payload);
    }

    tripRooms(trip: {
        id: string;
        routeId: string;
        vehicleId: string;
        driverId: string;
    }): string[] {
        return [
            trackingRooms.fleet,
            trackingRooms.route(trip.routeId),
            trackingRooms.trip(trip.id),
            trackingRooms.vehicle(trip.vehicleId),
            trackingRooms.user(trip.driverId),
        ];
    }
}
