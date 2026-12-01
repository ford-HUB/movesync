import { Injectable } from '@nestjs/common';
import {
    OccupancyStatus,
    Prisma,
    TripStatus,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

const liveInclude = {
    vehicle: {
        select: {
            id: true,
            type: true,
            plateNumber: true,
            capacity: true,
            make: true,
            model: true,
            color: true,
            activeModelId: true,
        },
    },
    route: {
        select: {
            id: true,
            code: true,
            name: true,
            origin: true,
            destination: true,
            direction: true,
            vehicleType: true,
            stops: {
                orderBy: { sequence: 'asc' },
                select: {
                    id: true,
                    sequence: true,
                    name: true,
                    lat: true,
                    lng: true,
                    distanceAlongMeters: true,
                },
            },
        },
    },
    driver: { select: { id: true, fullName: true } },
} satisfies Prisma.TripInclude;

export type TripLiveRecord = Prisma.TripGetPayload<{
    include: typeof liveInclude;
}>;

export type TripStopRecord = TripLiveRecord['route']['stops'][number];

export interface TripHistoryFilters {
    driverId?: string;
    vehicleId?: string;
    routeId?: string;
    status?: TripStatus;
    startedFrom?: Date;
    startedBefore?: Date;
    search?: string;
    skip: number;
    take: number;
}

@Injectable()
export class TripsRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(data: {
        driverId: string;
        vehicleId: string;
        routeId: string;
    }): Promise<TripLiveRecord> {
        return this.prisma.trip.create({ data, include: liveInclude });
    }

    findLive(id: string): Promise<TripLiveRecord | null> {
        return this.prisma.trip.findUnique({
            where: { id },
            include: liveInclude,
        });
    }

    findActiveByDriver(driverId: string): Promise<TripLiveRecord | null> {
        return this.prisma.trip.findFirst({
            where: { driverId, status: 'active' },
            include: liveInclude,
        });
    }

    findActiveByVehicle(vehicleId: string): Promise<TripLiveRecord | null> {
        return this.prisma.trip.findFirst({
            where: { vehicleId, status: 'active' },
            include: liveInclude,
        });
    }

    listActive(routeId?: string): Promise<TripLiveRecord[]> {
        return this.prisma.trip.findMany({
            where: { status: 'active', routeId },
            include: liveInclude,
            orderBy: { startedAt: 'asc' },
        });
    }

    listActiveSilentSince(before: Date) {
        return this.prisma.trip.findMany({
            where: {
                status: 'active',
                OR: [
                    { lastRecordedAt: { lt: before } },
                    { lastRecordedAt: null, startedAt: { lt: before } },
                ],
            },
            select: {
                id: true,
                trackingStatus: true,
                lastRecordedAt: true,
                startedAt: true,
            },
        });
    }

    updateLive(
        id: string,
        data: Prisma.TripUncheckedUpdateInput,
    ): Promise<TripLiveRecord> {
        return this.prisma.trip.update({
            where: { id },
            data,
            include: liveInclude,
        });
    }

    async writeLive(
        id: string,
        data: Prisma.TripUncheckedUpdateInput,
    ): Promise<void> {
        await this.prisma.trip.update({
            where: { id },
            data,
            select: { id: true },
        });
    }

    async close(
        id: string,
        status: Extract<TripStatus, 'completed' | 'cancelled'>,
        endReason: string,
        endedAt: Date,
    ): Promise<boolean> {
        const { count } = await this.prisma.trip.updateMany({
            where: { id, status: 'active' },
            data: { status, endReason, endedAt },
        });
        return count === 1;
    }

    async recordOccupancy(
        tripId: string,
        status: OccupancyStatus,
        count: number | null,
        peak: OccupancyStatus,
    ): Promise<TripLiveRecord> {
        const [, trip] = await this.prisma.$transaction([
            this.prisma.occupancyUpdate.create({
                data: { tripId, status, count },
            }),
            this.prisma.trip.update({
                where: { id: tripId },
                data: {
                    occupancy: status,
                    occupancyCount: count,
                    peakOccupancy: peak,
                },
                include: liveInclude,
            }),
        ]);
        return trip;
    }

    async listHistory(
        filters: TripHistoryFilters,
    ): Promise<{ items: TripLiveRecord[]; total: number }> {
        const where: Prisma.TripWhereInput = {
            driverId: filters.driverId,
            vehicleId: filters.vehicleId,
            routeId: filters.routeId,
            status: filters.status,
        };
        if (filters.startedFrom || filters.startedBefore) {
            where.startedAt = {
                gte: filters.startedFrom,
                lt: filters.startedBefore,
            };
        }
        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { driver: { fullName: contains } },
                { vehicle: { plateNumber: contains } },
                { route: { name: contains } },
                { route: { code: contains } },
            ];
        }
        const [items, total] = await this.prisma.$transaction([
            this.prisma.trip.findMany({
                where,
                include: liveInclude,
                orderBy: { startedAt: 'desc' },
                skip: filters.skip,
                take: filters.take,
            }),
            this.prisma.trip.count({ where }),
        ]);
        return { items, total };
    }

    countActive(): Promise<number> {
        return this.prisma.trip.count({ where: { status: 'active' } });
    }

    countActiveByOccupancy() {
        return this.prisma.trip.groupBy({
            by: ['occupancy'],
            where: { status: 'active' },
            _count: { _all: true },
        });
    }
}
