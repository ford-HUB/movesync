import {
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import type {
    User,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { RoutesService } from '../../routes/services/routes-service';
import {
    PaginatedVehiclesDto,
    VehicleDetailDto,
    VehicleTypeSettingDto,
} from '../dto/vehicle-response-dto';
import {
    AssignRouteDto,
    ListVehiclesQueryDto,
    UpdateVehicleDto,
    UpdateVehicleTypeSettingDto,
    VerifyCapacityDto,
} from '../dto/vehicles-admin-dto';
import { VehiclesRepository } from '../repositories/vehicles-repository';

const VEHICLE_NOT_FOUND = 'Vehicle not found';

@Injectable()
export class VehiclesAdminService {
    constructor(
        private readonly vehicles: VehiclesRepository,
        private readonly routes: RoutesService,
    ) {}

    async list(query: ListVehiclesQueryDto): Promise<PaginatedVehiclesDto> {
        const { items, total } = await this.vehicles.list({
            search: query.search,
            type: query.type,
            status: query.status,
            routeId: query.routeId,
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });
        return toDto(PaginatedVehiclesDto, {
            items,
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        });
    }

    async detail(id: string): Promise<VehicleDetailDto> {
        const record = await this.vehicles.findDetail(id);
        if (!record) throw new NotFoundException(VEHICLE_NOT_FOUND);
        const setting = await this.vehicles.findTypeSetting(record.type);
        return toDto(VehicleDetailDto, {
            ...record,
            maxCapacity: setting?.maxCapacity ?? null,
        });
    }

    async update(id: string, dto: UpdateVehicleDto): Promise<VehicleDetailDto> {
        await this.mustExist(id);
        await this.vehicles.update(id, {
            color: dto.color === undefined ? undefined : dto.color || null,
            status: dto.status,
        });
        return this.detail(id);
    }

    async verifyCapacity(
        id: string,
        dto: VerifyCapacityDto,
    ): Promise<VehicleDetailDto> {
        const vehicle = await this.mustExist(id);
        const setting = await this.vehicles.findTypeSetting(vehicle.type);
        if (setting && dto.capacity > setting.maxCapacity) {
            throw new UnprocessableEntityException({
                message: 'Validation failed',
                errors: [
                    {
                        path: 'capacity',
                        message: `The maximum for this vehicle type is ${setting.maxCapacity} passengers`,
                    },
                ],
            });
        }
        await this.vehicles.update(id, {
            capacity: dto.capacity,
            capacityVerified: true,
        });
        return this.detail(id);
    }

    async assignRoute(
        id: string,
        dto: AssignRouteDto,
        admin: User,
    ): Promise<VehicleDetailDto> {
        const vehicle = await this.mustExist(id);
        if (dto.routeId) {
            if (vehicle.status !== 'active') {
                throw new UnprocessableEntityException(
                    'Only active vehicles can be assigned to a route',
                );
            }
            await this.routes.assertAssignable(dto.routeId, vehicle.type);
        }
        if (vehicle.routeId !== dto.routeId) {
            await this.vehicles.assignRoute(id, dto.routeId, admin.id);
        }
        return this.detail(id);
    }

    async typeSettings(): Promise<VehicleTypeSettingDto[]> {
        const settings = await this.vehicles.listTypeSettings();
        return settings.map((setting) => toDto(VehicleTypeSettingDto, setting));
    }

    async updateTypeSetting(
        type: VehicleType,
        changes: UpdateVehicleTypeSettingDto,
    ): Promise<VehicleTypeSettingDto> {
        return toDto(
            VehicleTypeSettingDto,
            await this.vehicles.upsertTypeSetting(type, changes),
        );
    }

    private async mustExist(id: string) {
        const record = await this.vehicles.findDetail(id);
        if (!record) throw new NotFoundException(VEHICLE_NOT_FOUND);
        return record;
    }
}
