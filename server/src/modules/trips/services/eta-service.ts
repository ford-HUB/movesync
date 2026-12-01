import { Injectable } from '@nestjs/common';
import type { VehicleType } from '../../../infrastructures/prisma/generated/client';

export interface EtaStop {
    id: string;
    sequence: number;
    name: string;
    distanceAlongMeters: number;
}

export interface StopEta {
    stopId: string;
    sequence: number;
    name: string;
    distanceMeters: number;
    etaSeconds: number;
}

const DEFAULT_SPEED_MPS: Record<VehicleType, number> = {
    jeepney: 4.2,
    modern_jeepney: 4.2,
    bus: 4.7,
    uv_express: 5.5,
};

const MIN_SPEED_MPS = 1.5;
const MAX_SPEED_MPS = 25;
const PASSED_STOP_TOLERANCE_METERS = 25;
const SMOOTHING = 0.3;

@Injectable()
export class EtaService {
    effectiveSpeed(avgSpeedMps: number | null, type: VehicleType): number {
        const speed = avgSpeedMps ?? DEFAULT_SPEED_MPS[type];
        return Math.min(MAX_SPEED_MPS, Math.max(MIN_SPEED_MPS, speed));
    }

    smoothSpeed(previous: number | null, sample: number): number {
        const clamped = Math.min(MAX_SPEED_MPS, Math.max(0, sample));
        return previous === null
            ? clamped
            : previous + SMOOTHING * (clamped - previous);
    }

    upcomingStops(
        stops: EtaStop[],
        alongMeters: number | null,
        speedMps: number,
    ): StopEta[] {
        if (alongMeters === null) return [];
        return stops
            .filter(
                (stop) =>
                    stop.distanceAlongMeters >
                    alongMeters + PASSED_STOP_TOLERANCE_METERS,
            )
            .map((stop) => {
                const distanceMeters = stop.distanceAlongMeters - alongMeters;
                return {
                    stopId: stop.id,
                    sequence: stop.sequence,
                    name: stop.name,
                    distanceMeters,
                    etaSeconds: Math.round(distanceMeters / speedMps),
                };
            });
    }

    nextStopSequence(
        stops: EtaStop[],
        alongMeters: number | null,
    ): number | null {
        if (alongMeters === null) return null;
        return (
            stops.find(
                (stop) =>
                    stop.distanceAlongMeters >
                    alongMeters + PASSED_STOP_TOLERANCE_METERS,
            )?.sequence ?? null
        );
    }
}
