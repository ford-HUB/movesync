import {
    ConflictException,
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import {
    OccupancyStatus,
    Prisma,
    TrackingStatus,
    User,
} from '../../../infrastructures/prisma/generated/client';
import type { LatLng } from '../../../shared/types/lat-lng';
import { distanceMeters } from '../../../shared/utils/geo';
import { toDto } from '../../../shared/utils/to-dto';
import { RoutesService } from '../../routes/services/routes-service';
import { SubscriptionsService } from '../../subscriptions/services/subscriptions-service';
import {
    TRACKING_EVENTS,
    TrackingPublisher,
} from '../../tracking/services/tracking-publisher';
import { VehiclesService } from '../../vehicles/services/vehicles-service';
import { LiveVehicleDto, TripDto, TripEtaDto } from '../dto/trip-response-dto';
import {
    TripLiveRecord,
    TripsRepository,
} from '../repositories/trips-repository';
import { EtaService } from './eta-service';

export const TRIP_NOT_FOUND = 'Trip not found';

const OCCUPANCY_RANK: Record<OccupancyStatus, number> = {
    available: 0,
    nearly_full: 1,
    full: 2,
};

const NEARLY_FULL_RATIO = 0.7;

export interface LocationQuery {
    point: LatLng;
}

export type LiveStateChanges = Partial<
    Pick<
        TripLiveRecord,
        | 'lastLat'
        | 'lastLng'
        | 'lastAccuracy'
        | 'lastSpeed'
        | 'lastHeading'
        | 'lastRecordedAt'
        | 'lastAlongMeters'
        | 'lastOffsetMeters'
        | 'avgSpeedMps'
        | 'distanceMeters'
        | 'offRoute'
        | 'offRouteStreak'
        | 'trackingStatus'
        | 'nextStopSequence'
    >
>;

@Injectable()
export class TripsService {
    private readonly liveCache = new Map<string, TripLiveRecord>();

    constructor(
        private readonly trips: TripsRepository,
        private readonly eta: EtaService,
        private readonly vehicles: VehiclesService,
        private readonly routes: RoutesService,
        private readonly publisher: TrackingPublisher,
        private readonly subscriptions: SubscriptionsService,
    ) {}

    occupancyFromCount(count: number, capacity: number): OccupancyStatus {
        if (count >= capacity) return 'full';
        if (count >= capacity * NEARLY_FULL_RATIO) return 'nearly_full';
        return 'available';
    }

    toTripDto(record: TripLiveRecord): TripDto {
        const end = record.endedAt ?? new Date();
        return toDto(TripDto, {
            ...record,
            durationSeconds: Math.max(
                0,
                Math.round((end.getTime() - record.startedAt.getTime()) / 1000),
            ),
        });
    }

    toLive(record: TripLiveRecord, query?: LocationQuery): LiveVehicleDto {
        const speed = this.eta.effectiveSpeed(
            record.avgSpeedMps,
            record.vehicle.type,
        );
        const upcoming = this.eta.upcomingStops(
            record.route.stops,
            record.lastAlongMeters,
            speed,
        );
        const position =
            record.lastLat !== null && record.lastLng !== null
                ? { lat: record.lastLat, lng: record.lastLng }
                : null;

        let queryStop: { name: string; etaSeconds: number } | null = null;
        if (query && upcoming.length > 0) {
            const nearest = upcoming
                .map((stop) => {
                    const coords = record.route.stops.find(
                        (s) => s.id === stop.stopId,
                    );
                    return {
                        stop,
                        meters: coords
                            ? distanceMeters(query.point, coords)
                            : Number.POSITIVE_INFINITY,
                    };
                })
                .sort((a, b) => a.meters - b.meters)[0];
            queryStop = {
                name: nearest.stop.name,
                etaSeconds: nearest.stop.etaSeconds,
            };
        }

        return toDto(LiveVehicleDto, {
            tripId: record.id,
            vehicleId: record.vehicle.id,
            type: record.vehicle.type,
            plateNumber: record.vehicle.plateNumber,
            capacity: record.vehicle.capacity,
            modelId: record.vehicle.activeModelId,
            routeId: record.route.id,
            routeCode: record.route.code,
            routeName: record.route.name,
            destination: record.route.destination,
            direction: record.route.direction,
            driverName: record.driver.fullName,
            status: record.status,
            occupancy: record.occupancy,
            occupancyCount: record.occupancyCount,
            trackingStatus: record.trackingStatus,
            offRoute: record.offRoute,
            startedAt: record.startedAt,
            lastRecordedAt: record.lastRecordedAt,
            heading: record.lastHeading,
            speedMps: record.lastSpeed,
            alongMeters: record.lastAlongMeters,
            nextStopName: upcoming[0]?.name ?? null,
            etaToNextStopSeconds: upcoming[0]?.etaSeconds ?? null,
            distanceFromQueryMeters:
                query && position
                    ? distanceMeters(query.point, position)
                    : null,
            etaToQueryStopSeconds: queryStop?.etaSeconds ?? null,
            queryStopName: queryStop?.name ?? null,
            position,
        });
    }

    toEta(record: TripLiveRecord): TripEtaDto {
        const speed = this.eta.effectiveSpeed(
            record.avgSpeedMps,
            record.vehicle.type,
        );
        const stops = this.eta.upcomingStops(
            record.route.stops,
            record.lastAlongMeters,
            speed,
        );
        const next = this.eta.nextStopSequence(
            record.route.stops,
            record.lastAlongMeters,
        );
        return toDto(TripEtaDto, {
            tripId: record.id,
            vehicleId: record.vehicleId,
            currentStopSequence: next === null ? null : Math.max(0, next - 1),
            stops,
        });
    }

    async findLive(id: string): Promise<TripLiveRecord> {
        const record = await this.trips.findLive(id);
        if (!record) throw new NotFoundException(TRIP_NOT_FOUND);
        return record;
    }

    forgetVehicle(vehicleId: string): void {
        for (const [tripId, record] of this.liveCache) {
            if (record.vehicle.id === vehicleId) this.liveCache.delete(tripId);
        }
    }

    async findLiveCached(id: string): Promise<TripLiveRecord> {
        const cached = this.liveCache.get(id);
        if (cached) return cached;
        const record = await this.findLive(id);
        if (record.status === 'active') this.liveCache.set(id, record);
        return record;
    }

    findActiveByVehicle(vehicleId: string): Promise<TripLiveRecord | null> {
        return this.trips.findActiveByVehicle(vehicleId);
    }

    findActiveByDriver(driverId: string): Promise<TripLiveRecord | null> {
        return this.trips.findActiveByDriver(driverId);
    }

    listActive(routeId?: string): Promise<TripLiveRecord[]> {
        return this.trips.listActive(routeId);
    }

    listActiveSilentSince(before: Date) {
        return this.trips.listActiveSilentSince(before);
    }

    countActive(): Promise<number> {
        return this.trips.countActive();
    }

    async activeOccupancyCounts(): Promise<Record<OccupancyStatus, number>> {
        const groups = await this.trips.countActiveByOccupancy();
        const counts: Record<OccupancyStatus, number> = {
            available: 0,
            nearly_full: 0,
            full: 0,
        };
        for (const group of groups) counts[group.occupancy] = group._count._all;
        return counts;
    }

    async start(driver: User): Promise<TripLiveRecord> {
        const vehicle = await this.vehicles.findByDriverId(driver.id);
        if (!vehicle) {
            throw new UnprocessableEntityException(
                'Your vehicle is not registered yet. Wait for your registration to be approved.',
            );
        }
        if (vehicle.status !== 'active') {
            throw new UnprocessableEntityException(
                'Your vehicle is not active. Contact the administrator.',
            );
        }
        if (!vehicle.routeId) {
            throw new UnprocessableEntityException(
                'No route is assigned to your vehicle yet.',
            );
        }
        await this.routes.assertAssignable(vehicle.routeId, vehicle.type);
        await this.subscriptions.assertCanStartTrip(driver.id);
        if (await this.trips.findActiveByDriver(driver.id)) {
            throw new ConflictException('You already have an active trip.');
        }

        let trip: TripLiveRecord;
        try {
            trip = await this.trips.create({
                driverId: driver.id,
                vehicleId: vehicle.id,
                routeId: vehicle.routeId,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException(
                    'This vehicle or driver already has an active trip.',
                );
            }
            throw error;
        }
        this.publishStatus(trip);
        return trip;
    }

    async end(
        driver: User,
        tripId: string,
        final: { status?: OccupancyStatus; count?: number },
    ): Promise<TripLiveRecord> {
        const trip = await this.ownedActive(driver, tripId);
        if (final.status || final.count !== undefined) {
            await this.updateOccupancy(driver, tripId, final);
        }
        return this.close(trip.id, 'completed', 'Ended by the driver');
    }

    async updateOccupancy(
        driver: User,
        tripId: string,
        update: { status?: OccupancyStatus; count?: number },
    ): Promise<TripLiveRecord> {
        const trip = await this.ownedActive(driver, tripId);
        const count = update.count ?? null;
        if (count !== null && count > trip.vehicle.capacity) {
            throw new UnprocessableEntityException({
                message: 'Validation failed',
                errors: [
                    {
                        path: 'count',
                        message: `Your vehicle seats ${trip.vehicle.capacity} passengers`,
                    },
                ],
            });
        }
        const status =
            count !== null
                ? this.occupancyFromCount(count, trip.vehicle.capacity)
                : (update.status ?? trip.occupancy);
        const peak =
            OCCUPANCY_RANK[status] > OCCUPANCY_RANK[trip.peakOccupancy]
                ? status
                : trip.peakOccupancy;
        const updated = await this.trips.recordOccupancy(
            trip.id,
            status,
            count,
            peak,
        );
        this.liveCache.set(updated.id, updated);
        this.publisher.publish(
            TRACKING_EVENTS.occupancyUpdated,
            this.toLive(updated),
            this.publisher.tripRooms(updated),
        );
        return updated;
    }

    async close(
        tripId: string,
        status: 'completed' | 'cancelled',
        reason: string,
    ): Promise<TripLiveRecord> {
        const closed = await this.trips.close(
            tripId,
            status,
            reason,
            new Date(),
        );
        this.liveCache.delete(tripId);
        if (!closed)
            throw new ConflictException('This trip has already ended.');
        const trip = await this.findLive(tripId);
        this.publishStatus(trip);
        return trip;
    }

    async applyLiveState(
        trip: TripLiveRecord,
        changes: LiveStateChanges,
    ): Promise<TripLiveRecord> {
        await this.trips.writeLive(trip.id, changes);
        const updated: TripLiveRecord = {
            ...trip,
            ...changes,
            updatedAt: new Date(),
        };
        this.liveCache.set(trip.id, updated);
        return updated;
    }

    async setTrackingStatus(
        tripId: string,
        trackingStatus: TrackingStatus,
    ): Promise<TripLiveRecord> {
        const trip = await this.trips.updateLive(tripId, { trackingStatus });
        this.liveCache.set(trip.id, trip);
        this.publisher.publish(
            TRACKING_EVENTS.trackingStatusChanged,
            this.toLive(trip),
            this.publisher.tripRooms(trip),
        );
        return trip;
    }

    listHistory(filters: Parameters<TripsRepository['listHistory']>[0]) {
        return this.trips.listHistory(filters);
    }

    private async ownedActive(
        driver: User,
        tripId: string,
    ): Promise<TripLiveRecord> {
        const trip = await this.trips.findLive(tripId);
        if (!trip || trip.driverId !== driver.id) {
            throw new NotFoundException(TRIP_NOT_FOUND);
        }
        if (trip.status !== 'active') {
            throw new ConflictException('This trip has already ended.');
        }
        return trip;
    }

    private publishStatus(trip: TripLiveRecord): void {
        this.publisher.publish(
            TRACKING_EVENTS.tripStatusChanged,
            this.toLive(trip),
            this.publisher.tripRooms(trip),
        );
    }
}
