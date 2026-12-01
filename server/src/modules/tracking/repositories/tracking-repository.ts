import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';
import type { LatLng } from '../../../shared/types/lat-lng';

export interface NewPing {
    tripId: string;
    lat: number;
    lng: number;
    accuracy: number | null;
    speed: number | null;
    heading: number | null;
    alongMeters: number | null;
    offsetMeters: number | null;
    recordedAt: Date;
}

@Injectable()
export class TrackingRepository {
    constructor(private readonly prisma: PrismaService) {}

    async insertPing(ping: NewPing): Promise<boolean> {
        const { count } = await this.prisma.locationPing.createMany({
            data: [ping],
            skipDuplicates: true,
        });
        return count === 1;
    }

    async insertMatchedPing(
        routeId: string,
        ping: Omit<NewPing, 'alongMeters' | 'offsetMeters'>,
    ): Promise<{
        stored: boolean;
        alongMeters: number | null;
        offsetMeters: number | null;
    }> {
        const rows = await this.prisma.$queryRaw<
            { alongMeters: number | null; offsetMeters: number | null }[]
        >`
            WITH pt AS (
                SELECT ST_SetSRID(ST_MakePoint(${ping.lng}::float8, ${ping.lat}::float8), 4326) AS geom
            ),
            m AS (
                SELECT
                    ST_LineLocatePoint(r.path, pt.geom) * ST_Length(r.path::geography) AS along,
                    ST_Distance(r.path::geography, pt.geom::geography) AS off
                FROM routes AS r, pt
                WHERE r.id = ${routeId}::uuid AND r.path IS NOT NULL
            )
            INSERT INTO location_pings
                (trip_id, lat, lng, accuracy, speed, heading, along_meters, offset_meters, recorded_at)
            SELECT
                ${ping.tripId}::uuid,
                ${ping.lat}::float8,
                ${ping.lng}::float8,
                ${ping.accuracy}::float8,
                ${ping.speed}::float8,
                ${ping.heading}::float8,
                (SELECT along FROM m),
                (SELECT off FROM m),
                ${ping.recordedAt}::timestamptz
            ON CONFLICT (trip_id, recorded_at) DO NOTHING
            RETURNING along_meters AS "alongMeters", offset_meters AS "offsetMeters"`;
        const row = rows[0];
        return row
            ? {
                  stored: true,
                  alongMeters: row.alongMeters,
                  offsetMeters: row.offsetMeters,
              }
            : { stored: false, alongMeters: null, offsetMeters: null };
    }

    async traveledPath(tripId: string, limit: number): Promise<LatLng[]> {
        const rows = await this.prisma.locationPing.findMany({
            where: { tripId },
            orderBy: { recordedAt: 'desc' },
            take: limit,
            select: { lat: true, lng: true },
        });
        return rows.reverse();
    }
}
