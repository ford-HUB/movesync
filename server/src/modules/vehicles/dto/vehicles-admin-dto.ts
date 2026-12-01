import { Transform, Type } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
    ValidateIf,
} from 'class-validator';
import type {
    VehicleStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { ROUTE_VEHICLE_TYPES } from '../../routes/dto/routes-admin-dto';

export const VEHICLE_STATUSES = [
    'active',
    'inactive',
    'maintenance',
] as const satisfies readonly VehicleStatus[];

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class ListVehiclesQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    type?: VehicleType;

    @IsOptional()
    @IsIn(VEHICLE_STATUSES, { message: 'Select a valid status' })
    status?: VehicleStatus;

    @IsOptional()
    @IsUUID('4', { message: 'Select a valid route' })
    routeId?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    pageSize: number = 10;
}

export class UpdateVehicleDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(40)
    color?: string;

    @IsOptional()
    @IsIn(VEHICLE_STATUSES, { message: 'Select a valid status' })
    status?: VehicleStatus;
}

export class VerifyCapacityDto {
    @Type(() => Number)
    @IsInt({ message: 'Capacity must be a whole number' })
    @Min(1, { message: 'Capacity must be at least 1' })
    @Max(200)
    capacity!: number;
}

export class AssignRouteDto {
    @ValidateIf((dto: AssignRouteDto) => dto.routeId !== null)
    @IsUUID('4', { message: 'Select a valid route' })
    routeId!: string | null;
}

export class UpdateVehicleTypeSettingDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Max capacity must be a whole number' })
    @Min(1)
    @Max(200)
    maxCapacity?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Enter the base fare in centavos' })
    @Min(0)
    @Max(1_000_000)
    baseFareCentavos?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber({}, { message: 'Enter the kilometres covered by the base fare' })
    @Min(0)
    @Max(100)
    baseKm?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Enter the fare per kilometre in centavos' })
    @Min(0)
    @Max(100_000)
    perKmCentavos?: number;
}

export class VehicleTypeParamDto {
    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    type!: VehicleType;
}
