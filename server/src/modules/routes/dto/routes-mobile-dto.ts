import { Type } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsLatitude,
    IsLongitude,
    IsOptional,
    Max,
    Min,
} from 'class-validator';
import type { VehicleType } from '../../../infrastructures/prisma/generated/client';
import { ROUTE_VEHICLE_TYPES } from './routes-admin-dto';

export class ListActiveRoutesQueryDto {
    @IsOptional()
    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    vehicleType?: VehicleType;
}

export class NearbyStopsQueryDto {
    @Type(() => Number)
    @IsLatitude()
    lat!: number;

    @Type(() => Number)
    @IsLongitude()
    lng!: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(50)
    @Max(5000)
    radius: number = 1000;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limit: number = 20;
}
