import type { NotificationsService } from '../../notifications/services/notifications-service';
import type { TripLiveRecord } from '../../trips/repositories/trips-repository';
import type { TripsService } from '../../trips/services/trips-service';
import type { RideFollowsRepository } from '../repositories/ride-follows-repository';
import { RideAlertsService } from './ride-alerts-service';
import type { TrackingPublisher } from './tracking-publisher';

describe('RideAlertsService', () => {
    const trip = {
        id: 'trip-1',
        vehicleId: 'vehicle-1',
        route: { code: '01K' },
        vehicle: { plateNumber: 'ABC 123' },
    } as unknown as TripLiveRecord;

    const follower = (rideAlerts: boolean, commuterId: string) => ({
        id: `follow-${commuterId}`,
        commuterId,
        tripId: trip.id,
        lat: 10.3,
        lng: 123.9,
        approachingNotifiedAt: null,
        delayNotifiedAt: null,
        commuter: { rideAlerts },
    });

    const setup = () => {
        const follows = {
            findByTrip: jest
                .fn()
                .mockResolvedValue([
                    follower(true, 'alerts-on'),
                    follower(false, 'alerts-off'),
                ]),
            markApproaching: jest.fn().mockResolvedValue(undefined),
            markDelayed: jest.fn().mockResolvedValue(undefined),
        };
        const trips = {
            toLive: jest.fn().mockReturnValue({
                etaToQueryStopSeconds: 60,
                routeCode: '01K',
                plateNumber: 'ABC 123',
                queryStopName: 'Ayala',
            }),
        };
        const notifications = {
            notifyUsers: jest.fn().mockResolvedValue(undefined),
        };
        const publisher = { publish: jest.fn() };
        const service = new RideAlertsService(
            follows as unknown as RideFollowsRepository,
            trips as unknown as TripsService,
            notifications as unknown as NotificationsService,
            publisher as unknown as TrackingPublisher,
        );
        return { service, notifications };
    };

    const notified = (notifications: { notifyUsers: jest.Mock }) =>
        notifications.notifyUsers.mock.calls.map(([ids]: [string[]]) => ids[0]);

    it('sends "approaching" alerts only to commuters with rider alerts on', async () => {
        const { service, notifications } = setup();
        await service.onLiveUpdate(trip);
        expect(notified(notifications)).toEqual(['alerts-on']);
    });

    it('sends "signal lost" alerts only to commuters with rider alerts on', async () => {
        const { service, notifications } = setup();
        await service.onTrackingLost(trip);
        expect(notified(notifications)).toEqual(['alerts-on']);
    });
});
