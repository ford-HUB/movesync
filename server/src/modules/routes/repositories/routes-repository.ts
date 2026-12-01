import { Injectable } from '@nestjs/common';
import {
    Prisma,
    RouteStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';
import type { LatLng } from '../../../shared/types/lat-lng';
import {
    parseLineStringGeoJson,
    toLineStringGeoJson,
} from '../../../shared/utils/geo';

export interface RouteListFilters {
    search?: string;
    status?: RouteStatus;
    vehicleType?: VehicleType;
}

export interface RouteFields {
    code: string;
    name: string;
    vehicleType: VehicleType;
    origin: string;
    destination: string;
    direction: string | null;
    status?: RouteStatus;
}

export interface StopInput {
    name: string;
    lat: number;
    lng: number;
}

export interface RouteMatch {
    alongMeters: number;
    offsetMeters: number;
    lengthMeters: number;
}

export interface NearbyStopRow {
    id: string;
    name: string;
    lat: number;
    lng: number;
    routeId: string;
    routeCode: string;
    routeName: string;
    vehicleType: VehicleType;
    distanceMeters: number;
}

const summaryInclude = {
    _count: { select: { stops: true, vehicles: true } },
} satisfies Prisma.RouteInclude;

const detailInclude = {
    ...summaryInclude,
    stops: { orderBy: { sequence: 'asc' } },
} satisfies Prisma.RouteInclude;

export type RouteSummaryRecord = Prisma.RouteGetPayload<{
    include: typeof summaryInclude;
}>;

export type RouteDetailRecord = Prisma.RouteGetPayload<{
    include: typeof detailInclude;
}>;

@Injectable()
export class RoutesRepository {
    constructor(private readonly prisma: PrismaService) {}

    list(filters: RouteListFilters): Promise<RouteSummaryRecord[]> {
        const where: Prisma.RouteWhereInput = {
            status: filters.status,
            vehicleType: filters.vehicleType,
        };
        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { code: contains },
                { name: contains },
                { origin: contains },
                { destination: contains },
            ];
        }
        return this.prisma.route.findMany({
            where,
            include: summaryInclude,
            orderBy: [{ code: 'asc' }, { name: 'asc' }],
        });
    }

    listActiveWithStops(): Promise<RouteDetailRecord[]> {
        return this.prisma.route.findMany({
            where: { status: 'active' },
            include: detailInclude,
            orderBy: [{ code: 'asc' }, { name: 'asc' }],
        });
    }

    findDetail(id: string): Promise<RouteDetailRecord | null> {
        return this.prisma.route.findUnique({
            where: { id },
            include: detailInclude,
        });
    }

    create(fields: RouteFields): Promise<RouteSummaryRecord> {
        return this.prisma.route.create({
            data: fields,
            include: summaryInclude,
        });
    }

    update(
        id: string,
        fields: Partial<RouteFields>,
    ): Promise<RouteSummaryRecord> {
        return this.prisma.route.update({
            where: { id },
            data: fields,
            include: summaryInclude,
        });
    }

    countByStatus(status: RouteStatus): Promise<number> {
        return this.prisma.route.count({ where: { status } });
    }

    async replaceStops(routeId: string, stops: StopInput[]): Promise<void> {
        await this.prisma.$transaction(async (tx) => {
            await tx.routeStop.deleteMany({ where: { routeId } });
            await tx.routeStop.createMany({
                data: stops.map((stop, index) => ({
                    routeId,
                    sequence: index,
                    name: stop.name,
                    lat: stop.lat,
                    lng: stop.lng,
                })),
            });
        });
    }

    async hasPath(routeId: string): Promise<boolean> {
        const rows = await this.prisma.$queryRaw<{ present: boolean }[]>`
            SELECT path IS NOT NULL AS present FROM routes WHERE id = ${routeId}::uuid`;
        return rows[0]?.present ?? false;
    }

    async setPath(routeId: string, points: LatLng[]): Promise<void> {
        const geojson = toLineStringGeoJson(points);
        await this.prisma.$executeRaw`
            UPDATE routes
            SET path = ST_SetSRID(ST_GeomFromGeoJSON(${geojson}), 4326),
                distance_meters = ST_Length(ST_SetSRID(ST_GeomFromGeoJSON(${geojson}), 4326)::geography),
                updated_at = now()
            WHERE id = ${routeId}::uuid`;
        await this.recomputeStopDistances(routeId);
    }

    async recomputeStopDistances(routeId: string): Promise<void> {
        await this.prisma.$executeRaw`
            UPDATE route_stops AS s
            SET distance_along_meters =
                ST_LineLocatePoint(r.path, ST_SetSRID(ST_MakePoint(s.lng, s.lat), 4326))
                * ST_Length(r.path::geography)
            FROM routes AS r
            WHERE r.id = s.route_id
              AND r.id = ${routeId}::uuid
              AND r.path IS NOT NULL`;
    }

    async findPath(routeId: string): Promise<LatLng[]> {
        const rows = await this.prisma.$queryRaw<{ geojson: string | null }[]>`
            SELECT ST_AsGeoJSON(path) AS geojson FROM routes WHERE id = ${routeId}::uuid`;
        return parseLineStringGeoJson(rows[0]?.geojson ?? null);
    }

    async findPaths(routeIds: string[]): Promise<Map<string, LatLng[]>> {
        if (routeIds.length === 0) return new Map();
        const rows = await this.prisma.$queryRaw<
            { id: string; geojson: string | null }[]
        >`
            SELECT id::text AS id, ST_AsGeoJSON(path) AS geojson
            FROM routes
            WHERE id = ANY(${routeIds}::uuid[])`;
        return new Map(
            rows.map((row) => [row.id, parseLineStringGeoJson(row.geojson)]),
        );
    }

    async matchPoint(
        routeId: string,
        point: LatLng,
    ): Promise<RouteMatch | null> {
        const rows = await this.prisma.$queryRaw<RouteMatch[]>`
            WITH pt AS (
                SELECT ST_SetSRID(ST_MakePoint(${point.lng}, ${point.lat}), 4326) AS geom
            )
            SELECT
                ST_LineLocatePoint(r.path, pt.geom) * ST_Length(r.path::geography) AS "alongMeters",
                ST_Distance(r.path::geography, pt.geom::geography) AS "offsetMeters",
                ST_Length(r.path::geography) AS "lengthMeters"
            FROM routes AS r, pt
            WHERE r.id = ${routeId}::uuid AND r.path IS NOT NULL`;
        return rows[0] ?? null;
    }

    async pathBetween(
        routeId: string,
        fromMeters: number,
        toMeters: number,
    ): Promise<LatLng[]> {
        const rows = await this.prisma.$queryRaw<{ geojson: string | null }[]>`
            WITH r AS (
                SELECT path, NULLIF(ST_Length(path::geography), 0) AS len
                FROM routes
                WHERE id = ${routeId}::uuid AND path IS NOT NULL
            )
            SELECT ST_AsGeoJSON(
                ST_LineSubstring(
                    path,
                    LEAST(GREATEST(${fromMeters}::float8 / len, 0), 1),
                    LEAST(GREATEST(${toMeters}::float8 / len, 0), 1)
                )
            ) AS geojson
            FROM r
            WHERE ${toMeters}::float8 > ${fromMeters}::float8`;
        return parseLineStringGeoJson(rows[0]?.geojson ?? null);
    }

    nearbyStops(
        point: LatLng,
        radiusMeters: number,
        limit: number,
    ): Promise<NearbyStopRow[]> {
        return this.prisma.$queryRaw<NearbyStopRow[]>`
            WITH pt AS (
                SELECT ST_SetSRID(ST_MakePoint(${point.lng}, ${point.lat}), 4326)::geography AS geog
            )
            SELECT
                s.id::text AS id,
                s.name,
                s.lat,
                s.lng,
                r.id::text AS "routeId",
                r.code AS "routeCode",
                r.name AS "routeName",
                r.vehicle_type::text AS "vehicleType",
                ST_Distance(ST_SetSRID(ST_MakePoint(s.lng, s.lat), 4326)::geography, pt.geog) AS "distanceMeters"
            FROM route_stops AS s
            JOIN routes AS r ON r.id = s.route_id
            CROSS JOIN pt
            WHERE r.status = 'active'
              AND ST_DWithin(ST_SetSRID(ST_MakePoint(s.lng, s.lat), 4326)::geography, pt.geog, ${radiusMeters})
            ORDER BY "distanceMeters"
            LIMIT ${limit}`;
    }
}
