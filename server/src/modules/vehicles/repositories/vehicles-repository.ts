import { Injectable } from '@nestjs/common';
import {
    Prisma,
    VehicleStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface VehicleListFilters {
    search?: string;
    type?: VehicleType;
    status?: VehicleStatus;
    routeId?: string;
    skip: number;
    take: number;
}

export interface NewVehicle {
    driverId: string;
    applicationId: string;
    type: VehicleType;
    plateNumber: string;
    make: string;
    model: string;
    year: number | null;
    color: string | null;
    capacity: number;
    modelFile: {
        storageKey: string;
        fileName: string;
        sizeBytes: number;
        reviewedById: string | null;
    } | null;
}

export type VehicleChanges = Partial<{
    color: string | null;
    status: VehicleStatus;
    capacity: number;
    capacityVerified: boolean;
}>;

const routeSelect = {
    select: { id: true, code: true, name: true, vehicleType: true },
} as const;

const driverSelect = {
    select: { id: true, fullName: true, phone: true, email: true },
} as const;

const vehicleInclude = {
    driver: driverSelect,
    route: routeSelect,
    models: {
        where: { status: 'pending_verification' },
        select: { id: true },
        take: 1,
    },
} satisfies Prisma.VehicleInclude;

const vehicleDetailInclude = {
    ...vehicleInclude,
    assignments: {
        orderBy: { assignedAt: 'desc' },
        take: 20,
        include: {
            route: routeSelect,
            assignedBy: { select: { id: true, fullName: true } },
        },
    },
} satisfies Prisma.VehicleInclude;

export type VehicleRecord = Prisma.VehicleGetPayload<{
    include: typeof vehicleInclude;
}>;

export type VehicleDetailRecord = Prisma.VehicleGetPayload<{
    include: typeof vehicleDetailInclude;
}>;

@Injectable()
export class VehiclesRepository {
    constructor(private readonly prisma: PrismaService) {}

    async list(
        filters: VehicleListFilters,
    ): Promise<{ items: VehicleRecord[]; total: number }> {
        const where: Prisma.VehicleWhereInput = {
            type: filters.type,
            status: filters.status,
            routeId: filters.routeId,
        };
        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { plateNumber: contains },
                { make: contains },
                { model: contains },
                { driver: { fullName: contains } },
                { route: { name: contains } },
                { route: { code: contains } },
            ];
        }
        const [items, total] = await this.prisma.$transaction([
            this.prisma.vehicle.findMany({
                where,
                include: vehicleInclude,
                orderBy: { createdAt: 'desc' },
                skip: filters.skip,
                take: filters.take,
            }),
            this.prisma.vehicle.count({ where }),
        ]);
        return { items, total };
    }

    findDetail(id: string): Promise<VehicleDetailRecord | null> {
        return this.prisma.vehicle.findUnique({
            where: { id },
            include: vehicleDetailInclude,
        });
    }

    findByDriverId(driverId: string): Promise<VehicleRecord | null> {
        return this.prisma.vehicle.findUnique({
            where: { driverId },
            include: vehicleInclude,
        });
    }

    findByIds(ids: string[]): Promise<VehicleRecord[]> {
        return this.prisma.vehicle.findMany({
            where: { id: { in: ids } },
            include: vehicleInclude,
        });
    }

    findPlateOwner(plateNumber: string): Promise<{ driverId: string } | null> {
        return this.prisma.vehicle.findUnique({
            where: { plateNumber },
            select: { driverId: true },
        });
    }

    async upsertFromApplication(
        tx: Prisma.TransactionClient,
        vehicle: NewVehicle,
    ): Promise<{ id: string }> {
        const { driverId, modelFile, ...fields } = vehicle;
        const saved = await tx.vehicle.upsert({
            where: { driverId },
            create: { driverId, ...fields, status: 'active' },
            update: { ...fields, status: 'active' },
            select: { id: true },
        });
        if (modelFile) {
            const model = await tx.vehicleModel.create({
                data: {
                    vehicleId: saved.id,
                    ...modelFile,
                    status: 'verified',
                    reviewedAt: new Date(),
                },
                select: { id: true },
            });
            await tx.vehicle.update({
                where: { id: saved.id },
                data: { activeModelId: model.id },
            });
        }
        return saved;
    }

    update(id: string, changes: VehicleChanges): Promise<VehicleRecord> {
        return this.prisma.vehicle.update({
            where: { id },
            data: changes,
            include: vehicleInclude,
        });
    }

    async assignRoute(
        vehicleId: string,
        routeId: string | null,
        adminId: string,
    ): Promise<void> {
        await this.prisma.$transaction(async (tx) => {
            await tx.routeAssignment.updateMany({
                where: { vehicleId, unassignedAt: null },
                data: { unassignedAt: new Date() },
            });
            if (routeId) {
                await tx.routeAssignment.create({
                    data: { vehicleId, routeId, assignedById: adminId },
                });
            }
            await tx.vehicle.update({
                where: { id: vehicleId },
                data: { routeId },
            });
        });
    }

    countByStatus(status?: VehicleStatus): Promise<number> {
        return this.prisma.vehicle.count({ where: { status } });
    }

    listTypeSettings() {
        return this.prisma.vehicleTypeSetting.findMany({
            orderBy: { vehicleType: 'asc' },
        });
    }

    findTypeSetting(vehicleType: VehicleType) {
        return this.prisma.vehicleTypeSetting.findUnique({
            where: { vehicleType },
        });
    }

    upsertTypeSetting(
        vehicleType: VehicleType,
        changes: {
            maxCapacity?: number;
            baseFareCentavos?: number;
            baseKm?: number;
            perKmCentavos?: number;
        },
    ) {
        return this.prisma.vehicleTypeSetting.upsert({
            where: { vehicleType },
            create: {
                vehicleType,
                maxCapacity: changes.maxCapacity ?? 30,
                ...changes,
            },
            update: changes,
        });
    }
}
