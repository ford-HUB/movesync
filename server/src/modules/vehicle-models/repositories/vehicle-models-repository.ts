import { Injectable } from '@nestjs/common';
import type {
    DocumentStatus,
    VehicleModel,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface VehicleWithModels {
    id: string;
    driverId: string;
    plateNumber: string;
    activeModelId: string | null;
    activeModel: VehicleModel | null;
    latest: VehicleModel | null;
}

export interface NewVehicleModel {
    vehicleId: string;
    storageKey: string;
    fileName: string;
    sizeBytes: number;
}

@Injectable()
export class VehicleModelsRepository {
    constructor(private readonly prisma: PrismaService) {}

    async findVehicle(
        where: { id: string } | { driverId: string },
    ): Promise<VehicleWithModels | null> {
        const vehicle = await this.prisma.vehicle.findUnique({
            where,
            select: {
                id: true,
                driverId: true,
                plateNumber: true,
                activeModelId: true,
                activeModel: true,
                models: { orderBy: { uploadedAt: 'desc' }, take: 1 },
            },
        });
        if (!vehicle) return null;
        const { models, ...rest } = vehicle;
        return { ...rest, latest: models[0] ?? null };
    }

    findModel(id: string): Promise<VehicleModel | null> {
        return this.prisma.vehicleModel.findUnique({ where: { id } });
    }

    isActive(modelId: string): Promise<boolean> {
        return this.prisma.vehicle
            .count({ where: { activeModelId: modelId } })
            .then((count) => count > 0);
    }

    async replaceSubmission(
        model: NewVehicleModel,
        activeModelId: string | null,
    ): Promise<{ created: VehicleModel; removed: VehicleModel[] }> {
        return this.prisma.$transaction(async (tx) => {
            const removed = await tx.vehicleModel.findMany({
                where: {
                    vehicleId: model.vehicleId,
                    status: { not: 'verified' },
                    ...(activeModelId ? { id: { not: activeModelId } } : {}),
                },
            });
            if (removed.length > 0) {
                await tx.vehicleModel.deleteMany({
                    where: { id: { in: removed.map((row) => row.id) } },
                });
            }
            const created = await tx.vehicleModel.create({ data: model });
            return { created, removed };
        });
    }

    async review(
        modelId: string,
        vehicleId: string,
        status: Exclude<DocumentStatus, 'pending_verification'>,
        reason: string | null,
        adminId: string,
    ): Promise<boolean> {
        return this.prisma.$transaction(async (tx) => {
            const updated = await tx.vehicleModel.updateMany({
                where: {
                    id: modelId,
                    vehicleId,
                    status: {
                        in: ['pending_verification', 'correction_required'],
                    },
                },
                data: {
                    status,
                    statusReason: reason,
                    reviewedById: adminId,
                    reviewedAt: new Date(),
                },
            });
            if (updated.count === 0) return false;
            if (status === 'verified') {
                await tx.vehicle.update({
                    where: { id: vehicleId },
                    data: { activeModelId: modelId },
                });
            }
            return true;
        });
    }

    async countAwaitingReview(): Promise<number> {
        return this.prisma.vehicleModel.count({
            where: { status: 'pending_verification' },
        });
    }
}
