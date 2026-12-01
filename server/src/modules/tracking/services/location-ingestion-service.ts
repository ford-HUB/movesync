import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { distanceMeters } from '../../../shared/utils/geo';
import { toDto } from '../../../shared/utils/to-dto';
import type { TripLiveRecord } from '../../trips/repositories/trips-repository';
import { EtaService } from '../../trips/services/eta-service';
import {
    LiveStateChanges,
    TRIP_NOT_FOUND,
    TripsService,
} from '../../trips/services/trips-service';
import { LocationAckDto, LocationPointDto } from '../dto/tracking-dto';
import { TrackingRepository } from '../repositories/tracking-repository';
import {
    GPS_REJECTION_MESSAGES,
    GpsValidationService,
    PreviousFix,
} from './gps-validation-service';
import { RideAlertsService } from './ride-alerts-service';
import { TRACKING_EVENTS, TrackingPublisher } from './tracking-publisher';

const OFF_ROUTE_METERS = 75;
const BACK_ON_ROUTE_METERS = 50;
const OFF_ROUTE_STREAK = 3;

interface LiveState {
    previous: PreviousFix | null;
    distanceMeters: number;
    avgSpeedMps: number | null;
    alongMeters: number | null;
    offsetMeters: number | null;
    offRoute: boolean;
    offRouteStreak: number;
    latest: (LocationPointDto & { recordedAtDate: Date }) | null;
}

const TIMING_WINDOW = 25;

@Injectable()
export class LocationIngestionService {
    private readonly logger = new Logger(LocationIngestionService.name);
    private timings: number[] = [];

    constructor(
        private readonly trips: TripsService,
        private readonly eta: EtaService,
        private readonly validation: GpsValidationService,
        private readonly tracking: TrackingRepository,
        private readonly publisher: TrackingPublisher,
        private readonly alerts: RideAlertsService,
    ) {}

    async ingest(
        driver: User,
        tripId: string,
        points: LocationPointDto[],
        mode: 'live' | 'batch',
    ): Promise<LocationAckDto> {
        const startedAt = performance.now();
        try {
            return await this.ingestPoints(driver, tripId, points, mode);
        } finally {
            this.recordTiming(
                performance.now() - startedAt,
                points.length,
                mode,
            );
        }
    }

    private recordTiming(ms: number, count: number, mode: 'live' | 'batch') {
        this.logger.debug(
            `GPS ${mode} ingest: ${count} point(s) in ${Math.round(ms)} ms`,
        );
        this.timings.push(ms);
        if (this.timings.length < TIMING_WINDOW) return;
        const sorted = [...this.timings].sort((a, b) => a - b);
        const average =
            sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
        const p95 = sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)];
        this.logger.log(
            `GPS ingest over last ${sorted.length} updates: avg ${Math.round(average)} ms, p95 ${Math.round(p95)} ms`,
        );
        this.timings = [];
    }

    private async ingestPoints(
        driver: User,
        tripId: string,
        points: LocationPointDto[],
        mode: 'live' | 'batch',
    ): Promise<LocationAckDto> {
        const trip = await this.trips.findLiveCached(tripId);
        if (trip.driverId !== driver.id) {
            throw new NotFoundException(TRIP_NOT_FOUND);
        }
        if (trip.status !== 'active') {
            return toDto(LocationAckDto, {
                accepted: 0,
                rejected: points.length,
                rejections: points.map((point) => ({
                    recordedAt: point.recordedAt,
                    reason: 'This trip has already ended',
                })),
            });
        }

        const state: LiveState = {
            previous:
                trip.lastRecordedAt &&
                trip.lastLat !== null &&
                trip.lastLng !== null
                    ? {
                          lat: trip.lastLat,
                          lng: trip.lastLng,
                          recordedAt: trip.lastRecordedAt,
                      }
                    : null,
            distanceMeters: trip.distanceMeters,
            avgSpeedMps: trip.avgSpeedMps,
            alongMeters: trip.lastAlongMeters,
            offsetMeters: trip.lastOffsetMeters,
            offRoute: trip.offRoute,
            offRouteStreak: trip.offRouteStreak,
            latest: null,
        };
        const rejections: { recordedAt: string; reason: string }[] = [];
        let accepted = 0;

        const ordered = [...points]
            .map((point) => ({
                ...point,
                recordedAtDate: new Date(point.recordedAt),
            }))
            .sort(
                (a, b) =>
                    a.recordedAtDate.getTime() - b.recordedAtDate.getTime(),
            );

        for (const point of ordered) {
            const isLate =
                mode === 'batch' &&
                state.previous !== null &&
                point.recordedAtDate <= state.previous.recordedAt;
            const fix = {
                lat: point.lat,
                lng: point.lng,
                accuracy: point.accuracy,
                recordedAt: point.recordedAtDate,
            };
            const rejection = this.validation.validate(
                fix,
                isLate ? null : state.previous,
                mode,
            );
            if (rejection) {
                rejections.push({
                    recordedAt: point.recordedAt,
                    reason: GPS_REJECTION_MESSAGES[rejection],
                });
                continue;
            }

            const inserted = await this.tracking.insertMatchedPing(
                trip.routeId,
                {
                    tripId: trip.id,
                    lat: point.lat,
                    lng: point.lng,
                    accuracy: point.accuracy ?? null,
                    speed: point.speed ?? null,
                    heading: point.heading ?? null,
                    recordedAt: point.recordedAtDate,
                },
            );
            const match =
                inserted.alongMeters !== null && inserted.offsetMeters !== null
                    ? {
                          alongMeters: inserted.alongMeters,
                          offsetMeters: inserted.offsetMeters,
                      }
                    : null;
            if (!inserted.stored) {
                rejections.push({
                    recordedAt: point.recordedAt,
                    reason: 'Duplicate location',
                });
                continue;
            }
            accepted += 1;
            if (isLate) continue;

            this.advance(state, point, match);
        }

        if (state.latest) await this.commit(trip, state);

        return toDto(LocationAckDto, {
            accepted,
            rejected: rejections.length,
            rejections,
        });
    }

    private advance(
        state: LiveState,
        point: LocationPointDto & { recordedAtDate: Date },
        match: { alongMeters: number; offsetMeters: number } | null,
    ): void {
        if (state.previous) {
            const elapsed =
                (point.recordedAtDate.getTime() -
                    state.previous.recordedAt.getTime()) /
                1000;
            state.distanceMeters += distanceMeters(state.previous, point);
            const progress =
                match && state.alongMeters !== null
                    ? match.alongMeters - state.alongMeters
                    : null;
            const sample =
                progress !== null && progress > 0 && elapsed > 0
                    ? progress / elapsed
                    : point.speed;
            if (sample !== undefined && sample !== null) {
                state.avgSpeedMps = this.eta.smoothSpeed(
                    state.avgSpeedMps,
                    sample,
                );
            }
        }

        if (match) {
            state.alongMeters = match.alongMeters;
            state.offsetMeters = match.offsetMeters;
            if (match.offsetMeters > OFF_ROUTE_METERS) {
                state.offRouteStreak += 1;
                if (state.offRouteStreak >= OFF_ROUTE_STREAK) {
                    state.offRoute = true;
                }
            } else if (match.offsetMeters < BACK_ON_ROUTE_METERS) {
                state.offRouteStreak = 0;
                state.offRoute = false;
            }
        }

        state.previous = {
            lat: point.lat,
            lng: point.lng,
            recordedAt: point.recordedAtDate,
        };
        state.latest = point;
    }

    private async commit(
        trip: TripLiveRecord,
        state: LiveState,
    ): Promise<void> {
        const latest = state.latest!;
        const data: LiveStateChanges = {
            lastLat: latest.lat,
            lastLng: latest.lng,
            lastAccuracy: latest.accuracy ?? null,
            lastSpeed: latest.speed ?? null,
            lastHeading: latest.heading ?? null,
            lastRecordedAt: new Date(
                Math.min(latest.recordedAtDate.getTime(), Date.now()),
            ),
            lastAlongMeters: state.alongMeters,
            lastOffsetMeters: state.offsetMeters,
            avgSpeedMps: state.avgSpeedMps,
            distanceMeters: state.distanceMeters,
            offRoute: state.offRoute,
            offRouteStreak: state.offRouteStreak,
            trackingStatus: 'live',
            nextStopSequence: this.eta.nextStopSequence(
                trip.route.stops,
                state.alongMeters,
            ),
        };
        const updated = await this.trips.applyLiveState(trip, data);
        const rooms = this.publisher.tripRooms(updated);
        const live = this.trips.toLive(updated);

        this.publisher.publish(TRACKING_EVENTS.locationUpdated, live, rooms);
        this.publisher.publish(
            TRACKING_EVENTS.etaUpdated,
            this.trips.toEta(updated),
            rooms,
        );
        if (updated.offRoute !== trip.offRoute) {
            this.publisher.publish(TRACKING_EVENTS.routeDeviation, live, rooms);
        }
        if (trip.trackingStatus !== 'live') {
            this.publisher.publish(
                TRACKING_EVENTS.trackingStatusChanged,
                live,
                rooms,
            );
        }
        void this.alerts.onLiveUpdate(updated);
    }
}
