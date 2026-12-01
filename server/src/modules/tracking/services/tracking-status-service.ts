import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import type { TrackingStatus } from '../../../infrastructures/prisma/generated/client';
import { TripsService } from '../../trips/services/trips-service';
import { RideAlertsService } from './ride-alerts-service';

const CHECK_INTERVAL_MS = 15_000;
const DELAYED_AFTER_MS = 30_000;
const LOST_AFTER_MS = 2 * 60_000;
const AUTO_COMPLETE_AFTER_MS = 2 * 60 * 60_000;

@Injectable()
export class TrackingStatusService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(TrackingStatusService.name);
    private timer: NodeJS.Timeout | null = null;
    private running = false;

    constructor(
        private readonly trips: TripsService,
        private readonly alerts: RideAlertsService,
    ) {}

    onModuleInit(): void {
        if (process.env.NODE_ENV === 'test') return;
        this.timer = setInterval(() => void this.sweep(), CHECK_INTERVAL_MS);
    }

    onModuleDestroy(): void {
        if (this.timer) clearInterval(this.timer);
    }

    async sweep(now = new Date()): Promise<void> {
        if (this.running) return;
        this.running = true;
        try {
            const silent = await this.trips.listActiveSilentSince(
                new Date(now.getTime() - DELAYED_AFTER_MS),
            );
            for (const trip of silent) {
                const last = trip.lastRecordedAt ?? trip.startedAt;
                const age = now.getTime() - last.getTime();
                if (age >= AUTO_COMPLETE_AFTER_MS) {
                    await this.trips.close(
                        trip.id,
                        'completed',
                        'Auto-completed after 2 hours without GPS updates',
                    );
                    await this.alerts.onTripClosed(trip.id);
                    continue;
                }
                const status: TrackingStatus =
                    age >= LOST_AFTER_MS ? 'lost' : 'delayed';
                if (status !== trip.trackingStatus) {
                    const updated = await this.trips.setTrackingStatus(
                        trip.id,
                        status,
                    );
                    if (status === 'lost')
                        await this.alerts.onTrackingLost(updated);
                }
            }
        } catch (error) {
            this.logger.error(
                `Tracking status sweep failed: ${(error as Error).message}`,
            );
        } finally {
            this.running = false;
        }
    }
}
