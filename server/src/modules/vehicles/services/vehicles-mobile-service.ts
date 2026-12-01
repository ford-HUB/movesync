import { Injectable } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { RoutesService } from '../../routes/services/routes-service';
import { DriverAssignmentDto, FareTableDto } from '../dto/vehicle-response-dto';

const FARE_DISCOUNT_PERCENT = 20;
import { VehiclesRepository } from '../repositories/vehicles-repository';

@Injectable()
export class VehiclesMobileService {
    constructor(
        private readonly vehicles: VehiclesRepository,
        private readonly routes: RoutesService,
    ) {}

    async fares(): Promise<FareTableDto> {
        const settings = await this.vehicles.listTypeSettings();
        return toDto(FareTableDto, {
            discountPercent: FARE_DISCOUNT_PERCENT,
            fares: settings,
        });
    }

    async assignment(driver: User): Promise<DriverAssignmentDto> {
        const vehicle = await this.vehicles.findByDriverId(driver.id);
        const route = vehicle?.routeId
            ? await this.routes.detail(vehicle.routeId)
            : null;
        return toDto(DriverAssignmentDto, { vehicle, route });
    }
}
