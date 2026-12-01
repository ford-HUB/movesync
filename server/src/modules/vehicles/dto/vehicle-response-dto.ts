import { Expose, Transform, Type } from 'class-transformer';
import type {
    VehicleStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { RouteDetailDto } from '../../routes/dto/route-response-dto';

export class VehicleDriverDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
    @Expose() phone!: string | null;
    @Expose() email!: string | null;
}

export class VehicleRouteDto {
    @Expose() id!: string;
    @Expose() code!: string;
    @Expose() name!: string;
    @Expose() vehicleType!: VehicleType;
}

export class VehicleDto {
    @Expose() id!: string;
    @Expose() type!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() make!: string;
    @Expose() model!: string;
    @Expose() year!: number | null;
    @Expose() color!: string | null;
    @Expose() capacity!: number;
    @Expose() capacityVerified!: boolean;
    @Expose() status!: VehicleStatus;
    @Expose() activeModelId!: string | null;

    @Expose()
    @Transform(({ obj }: { obj: { models?: unknown[] } }) =>
        Boolean(obj.models?.length),
    )
    modelAwaitingReview!: boolean;

    @Expose() createdAt!: Date;
    @Expose() updatedAt!: Date;

    @Expose()
    @Type(() => VehicleDriverDto)
    driver!: VehicleDriverDto;

    @Expose()
    @Type(() => VehicleRouteDto)
    route!: VehicleRouteDto | null;
}

export class AssignedByDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
}

export class RouteAssignmentDto {
    @Expose() id!: string;
    @Expose() assignedAt!: Date;
    @Expose() unassignedAt!: Date | null;

    @Expose()
    @Type(() => VehicleRouteDto)
    route!: VehicleRouteDto;

    @Expose()
    @Type(() => AssignedByDto)
    assignedBy!: AssignedByDto;
}

export class VehicleDetailDto extends VehicleDto {
    @Expose() maxCapacity!: number | null;

    @Expose()
    @Type(() => RouteAssignmentDto)
    assignments!: RouteAssignmentDto[];
}

export class PaginatedVehiclesDto {
    @Expose()
    @Type(() => VehicleDto)
    items!: VehicleDto[];

    @Expose() page!: number;
    @Expose() pageSize!: number;
    @Expose() total!: number;
    @Expose() totalPages!: number;
}

export class VehicleTypeSettingDto {
    @Expose() vehicleType!: VehicleType;
    @Expose() maxCapacity!: number;
    @Expose() baseFareCentavos!: number;
    @Expose() baseKm!: number;
    @Expose() perKmCentavos!: number;
    @Expose() updatedAt!: Date;
}

export class FareDto {
    @Expose() vehicleType!: VehicleType;
    @Expose() baseFareCentavos!: number;
    @Expose() baseKm!: number;
    @Expose() perKmCentavos!: number;
}

export class FareTableDto {
    @Expose() discountPercent!: number;

    @Expose()
    @Type(() => FareDto)
    fares!: FareDto[];
}

export class DriverAssignmentDto {
    @Expose()
    @Type(() => VehicleDto)
    vehicle!: VehicleDto | null;

    @Expose()
    @Type(() => RouteDetailDto)
    route!: RouteDetailDto | null;
}
