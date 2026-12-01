import { ConflictException, Injectable } from '@nestjs/common';
import type {
    Prisma,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { VehicleDto } from '../dto/vehicle-response-dto';
import {
    NewVehicle,
    VehicleRecord,
    VehiclesRepository,
} from '../repositories/vehicles-repository';

@Injectable()
export class VehiclesService {
    constructor(private readonly vehicles: VehiclesRepository) {}

    toDto(record: VehicleRecord): VehicleDto {
        return toDto(VehicleDto, record);
    }

    findByDriverId(driverId: string): Promise<VehicleRecord | null> {
        return this.vehicles.findByDriverId(driverId);
    }

    findByIds(ids: string[]): Promise<VehicleRecord[]> {
        return this.vehicles.findByIds(ids);
    }

    countActive(): Promise<number> {
        return this.vehicles.countByStatus('active');
    }

    async maxCapacity(type: VehicleType): Promise<number | null> {
        return (await this.vehicles.findTypeSetting(type))?.maxCapacity ?? null;
    }

    async assertPlateAvailable(
        plateNumber: string,
        driverId: string,
    ): Promise<void> {
        const owner = await this.vehicles.findPlateOwner(plateNumber);
        if (owner && owner.driverId !== driverId) {
            throw new ConflictException(
                'Another registered vehicle already uses this plate number',
            );
        }
    }

    async createFromApplication(
        tx: Prisma.TransactionClient,
        vehicle: NewVehicle,
    ): Promise<{ id: string }> {
        await this.assertPlateAvailable(vehicle.plateNumber, vehicle.driverId);
        return this.vehicles.upsertFromApplication(tx, vehicle);
    }
}
