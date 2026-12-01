import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface PeriodTotals {
    totalTrips: number;
    completedTrips: number;
    distanceMeters: number;
    estimatedPassengers: number;
    onTimeTrips: number;
    ratedTrips: number;
}

export interface RouteTripCount {
    routeId: string;
    code: string;
    name: string;
    trips: number;
}

export interface OccupancyCount {
    occupancy: 'available' | 'nearly_full' | 'full';
    trips: number;
}

const ON_TIME_FACTOR = 1.2;
const MEDIAN_WINDOW_DAYS = 30;

@Injectable()
export class AnalyticsRepository {
    constructor(private readonly prisma: PrismaService) {}

    async pendingApplications(): Promise<number> {
        return this.prisma.driverApplication.count({
            where: { status: { in: ['pending_review', 'under_review'] } },
        });
    }

    async correctionApplications(): Promise<number> {
        return this.prisma.driverApplication.count({
            where: { status: 'correction_requested' },
        });
    }

    async periodTotals(from: Date, to: Date): Promise<PeriodTotals> {
        const rows = await this.prisma.$queryRaw<
            {
                total_trips: bigint;
                completed_trips: bigint;
                distance_meters: number | null;
                estimated_passengers: bigint | null;
                on_time_trips: bigint;
                rated_trips: bigint;
            }[]
        >`
            WITH period AS (
                SELECT * FROM trips
                WHERE started_at >= ${from} AND started_at < ${to}
                  AND status <> 'cancelled'
            ),
            medians AS (
                SELECT route_id,
                       percentile_cont(0.5) WITHIN GROUP (
                           ORDER BY EXTRACT(EPOCH FROM ended_at - started_at)
                       ) AS median_seconds
                FROM trips
                WHERE status = 'completed'
                  AND ended_at >= ${to}::timestamptz - make_interval(days => ${MEDIAN_WINDOW_DAYS})
                  AND ended_at < ${to}
                GROUP BY route_id
            ),
            passengers AS (
                SELECT o.trip_id, MAX(o.count) AS peak
                FROM occupancy_updates o
                JOIN period p ON p.id = o.trip_id
                WHERE o.count IS NOT NULL
                GROUP BY o.trip_id
            )
            SELECT
                (SELECT COUNT(*) FROM period) AS total_trips,
                (SELECT COUNT(*) FROM period WHERE status = 'completed') AS completed_trips,
                (SELECT COALESCE(SUM(distance_meters), 0) FROM period) AS distance_meters,
                (SELECT COALESCE(SUM(peak), 0) FROM passengers) AS estimated_passengers,
                (SELECT COUNT(*) FROM period p JOIN medians m USING (route_id)
                  WHERE p.status = 'completed'
                    AND EXTRACT(EPOCH FROM p.ended_at - p.started_at) <= ${ON_TIME_FACTOR} * m.median_seconds) AS on_time_trips,
                (SELECT COUNT(*) FROM period p JOIN medians m USING (route_id)
                  WHERE p.status = 'completed') AS rated_trips`;
        const row = rows[0];
        return {
            totalTrips: Number(row.total_trips),
            completedTrips: Number(row.completed_trips),
            distanceMeters: Number(row.distance_meters ?? 0),
            estimatedPassengers: Number(row.estimated_passengers ?? 0),
            onTimeTrips: Number(row.on_time_trips),
            ratedTrips: Number(row.rated_trips),
        };
    }

    async tripsByRoute(from: Date, to: Date): Promise<RouteTripCount[]> {
        const rows = await this.prisma.$queryRaw<
            { route_id: string; code: string; name: string; trips: bigint }[]
        >`
            SELECT r.id::text AS route_id, r.code, r.name, COUNT(t.id) AS trips
            FROM trips t
            JOIN routes r ON r.id = t.route_id
            WHERE t.started_at >= ${from} AND t.started_at < ${to}
              AND t.status <> 'cancelled'
            GROUP BY r.id, r.code, r.name
            ORDER BY trips DESC
            LIMIT 10`;
        return rows.map((row) => ({
            routeId: row.route_id,
            code: row.code,
            name: row.name,
            trips: Number(row.trips),
        }));
    }

    async occupancyDistribution(
        from: Date,
        to: Date,
    ): Promise<OccupancyCount[]> {
        const rows = await this.prisma.$queryRaw<
            { occupancy: OccupancyCount['occupancy']; trips: bigint }[]
        >`
            SELECT peak_occupancy::text AS occupancy, COUNT(*) AS trips
            FROM trips
            WHERE started_at >= ${from} AND started_at < ${to}
              AND status <> 'cancelled'
            GROUP BY peak_occupancy`;
        return rows.map((row) => ({
            occupancy: row.occupancy,
            trips: Number(row.trips),
        }));
    }
}
