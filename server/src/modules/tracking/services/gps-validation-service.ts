import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LatLng } from '../../../shared/types/lat-lng';
import { distanceMeters } from '../../../shared/utils/geo';

export interface GpsFix extends LatLng {
    accuracy?: number;
    recordedAt: Date;
}

export interface PreviousFix extends LatLng {
    recordedAt: Date;
}

export type GpsRejection =
    | 'outside_service_area'
    | 'low_accuracy'
    | 'future_timestamp'
    | 'too_old'
    | 'out_of_order'
    | 'impossible_speed';

interface BoundingBox {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
}

const METRO_CEBU: BoundingBox = {
    minLat: 10.15,
    minLng: 123.75,
    maxLat: 10.55,
    maxLng: 124.1,
};

const MAX_ACCURACY_METERS = 100;
const MAX_FUTURE_SKEW_MS = 30_000;
const MAX_SPEED_MPS = 120 / 3.6;
const LIVE_MAX_AGE_MS = 10 * 60_000;
const BATCH_MAX_AGE_MS = 24 * 60 * 60_000;

export const GPS_REJECTION_MESSAGES: Record<GpsRejection, string> = {
    outside_service_area: 'Location is outside the service area',
    low_accuracy: 'GPS accuracy is too low',
    future_timestamp: 'Location time is in the future',
    too_old: 'Location is too old',
    out_of_order: 'Location is older than the last accepted one',
    impossible_speed: 'Location jump is too far for the time elapsed',
};

@Injectable()
export class GpsValidationService {
    private readonly area: BoundingBox;

    constructor(config: ConfigService) {
        this.area = this.parseBox(config.get<string>('SERVICE_AREA_BBOX'));
    }

    validate(
        fix: GpsFix,
        previous: PreviousFix | null,
        mode: 'live' | 'batch',
        now = new Date(),
    ): GpsRejection | null {
        if (
            fix.lat < this.area.minLat ||
            fix.lat > this.area.maxLat ||
            fix.lng < this.area.minLng ||
            fix.lng > this.area.maxLng
        ) {
            return 'outside_service_area';
        }
        if (fix.accuracy !== undefined && fix.accuracy > MAX_ACCURACY_METERS) {
            return 'low_accuracy';
        }
        const age = now.getTime() - fix.recordedAt.getTime();
        if (age < -MAX_FUTURE_SKEW_MS) return 'future_timestamp';
        if (age > (mode === 'live' ? LIVE_MAX_AGE_MS : BATCH_MAX_AGE_MS)) {
            return 'too_old';
        }
        if (previous) {
            const elapsedSeconds =
                (fix.recordedAt.getTime() - previous.recordedAt.getTime()) /
                1000;
            if (elapsedSeconds <= 0) return 'out_of_order';
            if (
                distanceMeters(previous, fix) / elapsedSeconds >
                MAX_SPEED_MPS
            ) {
                return 'impossible_speed';
            }
        }
        return null;
    }

    private parseBox(raw: string | undefined): BoundingBox {
        const parts = raw?.split(',').map((part) => Number(part.trim()));
        if (!parts || parts.length !== 4 || parts.some(Number.isNaN)) {
            return METRO_CEBU;
        }
        const [minLat, minLng, maxLat, maxLng] = parts;
        return { minLat, minLng, maxLat, maxLng };
    }
}
