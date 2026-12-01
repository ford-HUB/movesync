import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { NotificationsService } from '../../notifications/services/notifications-service';
import type { TripLiveRecord } from '../../trips/repositories/trips-repository';
import { TripsService } from '../../trips/services/trips-service';
import { RideFollowsRepository } from '../repositories/ride-follows-repository';
import { TrackingPublisher, trackingRooms } from './tracking-publisher';

const APPROACHING_SECONDS = 120;
export const NOTIFICATION_CREATED = 'notification:created';

@Injectable()
export class RideAlertsService {
    private readonly logger = new Logger(RideAlertsService.name);

    constructor(
        private readonly follows: RideFollowsRepository,
        private readonly trips: TripsService,
        private readonly notifications: NotificationsService,
        private readonly publisher: TrackingPublisher,
    ) {}

    async follow(
        commuter: User,
        vehicleId: string,
        point: { lat: number; lng: number } | null,
    ) {
        const trip = await this.trips.findActiveByVehicle(vehicleId);
        if (!trip) {
            throw new NotFoundException(
                'This vehicle is not on a trip right now',
            );
        }
        await this.follows.upsert({
            commuterId: commuter.id,
            tripId: trip.id,
            lat: point?.lat ?? null,
            lng: point?.lng ?? null,
        });
        return this.current(commuter);
    }

    async unfollow(commuter: User) {
        await this.follows.remove(commuter.id);
        return { vehicleId: null, tripId: null };
    }

    async current(commuter: User) {
        const follow = await this.follows.findByCommuter(commuter.id);
        if (!follow) return { vehicleId: null, tripId: null };
        if (follow.trip.status !== 'active') {
            await this.follows.remove(commuter.id);
            return { vehicleId: null, tripId: null };
        }
        return { vehicleId: follow.trip.vehicleId, tripId: follow.tripId };
    }

    async onLiveUpdate(trip: TripLiveRecord): Promise<void> {
        try {
            const followers = await this.follows.findByTrip(trip.id);
            const now = new Date();
            for (const follower of followers) {
                if (follower.delayNotifiedAt) {
                    await this.follows.markDelayed(follower.id, null);
                }
                if (
                    !follower.commuter.rideAlerts ||
                    follower.approachingNotifiedAt ||
                    follower.lat === null ||
                    follower.lng === null
                ) {
                    continue;
                }
                const live = this.trips.toLive(trip, {
                    point: { lat: follower.lat, lng: follower.lng },
                });
                if (
                    live.etaToQueryStopSeconds !== null &&
                    live.etaToQueryStopSeconds <= APPROACHING_SECONDS
                ) {
                    await this.follows.markApproaching(follower.id, now);
                    await this.notify(follower.commuterId, {
                        type: 'vehicle_approaching',
                        title: `${live.routeCode} ${live.plateNumber} is approaching`,
                        body: `Your ride reaches ${live.queryStopName ?? 'your stop'} in about ${Math.max(1, Math.round(live.etaToQueryStopSeconds / 60))} min.`,
                        metadata: {
                            tripId: trip.id,
                            vehicleId: trip.vehicleId,
                        },
                    });
                }
            }
        } catch (error) {
            this.logger.error(
                `Ride alerts failed: ${(error as Error).message}`,
            );
        }
    }

    async onTrackingLost(trip: TripLiveRecord): Promise<void> {
        try {
            const followers = await this.follows.findByTrip(trip.id);
            for (const follower of followers) {
                if (!follower.commuter.rideAlerts || follower.delayNotifiedAt)
                    continue;
                await this.follows.markDelayed(follower.id, new Date());
                await this.notify(follower.commuterId, {
                    type: 'trip_delayed',
                    title: `${trip.route.code} ${trip.vehicle.plateNumber} lost its GPS signal`,
                    body: 'Its position may be out of date. Arrival times will update when the signal returns.',
                    metadata: { tripId: trip.id, vehicleId: trip.vehicleId },
                });
            }
        } catch (error) {
            this.logger.error(
                `Delay alerts failed: ${(error as Error).message}`,
            );
        }
    }

    async onTripClosed(tripId: string): Promise<void> {
        await this.follows.removeForTrip(tripId).catch(() => undefined);
    }

    private async notify(
        commuterId: string,
        notification: Parameters<NotificationsService['notifyUsers']>[1],
    ): Promise<void> {
        await this.notifications.notifyUsers([commuterId], notification);
        this.publisher.publish(
            NOTIFICATION_CREATED,
            {
                type: notification.type,
                title: notification.title,
                body: notification.body,
            },
            [trackingRooms.user(commuterId)],
        );
    }
}
