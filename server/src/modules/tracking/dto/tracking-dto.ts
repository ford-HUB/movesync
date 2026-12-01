import { Expose, Transform, Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsIn,
    IsInt,
    IsISO8601,
    IsLatitude,
    IsLongitude,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import type {
    OccupancyStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { ROUTE_VEHICLE_TYPES } from '../../routes/dto/routes-admin-dto';
import { OCCUPANCY_STATUSES } from '../../trips/dto/trips-mobile-dto';

export class LocationPointDto {
    @IsLatitude()
    lat!: number;

    @IsLongitude()
    lng!: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    accuracy?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    speed?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(360)
    heading?: number;

    @IsISO8601()
    recordedAt!: string;
}

export class LocationUpdateDto extends LocationPointDto {
    @IsUUID('4')
    tripId!: string;
}

export class SubmitLocationsDto {
    @IsUUID('4')
    tripId!: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(500)
    @ValidateNested({ each: true })
    @Type(() => LocationPointDto)
    points!: LocationPointDto[];
}

export class SubscribeDto {
    @IsOptional()
    @IsUUID('4')
    routeId?: string;

    @IsOptional()
    @IsUUID('4')
    tripId?: string;

    @IsOptional()
    @IsUUID('4')
    vehicleId?: string;
}

export class FollowRideDto {
    @IsUUID('4')
    vehicleId!: string;

    @IsOptional()
    @IsLatitude()
    lat?: number;

    @IsOptional()
    @IsLongitude()
    lng?: number;
}

export class FollowStateDto {
    @Expose() vehicleId!: string | null;
    @Expose() tripId!: string | null;
}

export class FleetQueryDto {
    @IsOptional()
    @IsUUID('4')
    routeId?: string;
}

export const VEHICLE_SORTS = ['nearest', 'eta'] as const;

export class SearchVehiclesQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsLatitude()
    lat?: number;

    @IsOptional()
    @Type(() => Number)
    @IsLongitude()
    lng?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(100)
    @Max(20000)
    radius: number = 3000;

    @IsOptional()
    @IsIn(ROUTE_VEHICLE_TYPES)
    type?: VehicleType;

    @IsOptional()
    @IsUUID('4')
    routeId?: string;

    @IsOptional()
    @IsIn(OCCUPANCY_STATUSES)
    occupancy?: OccupancyStatus;

    @IsOptional()
    @IsIn(VEHICLE_SORTS)
    sort: (typeof VEHICLE_SORTS)[number] = 'nearest';

    @IsOptional()
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @IsString()
    @MaxLength(100)
    query?: string;
}

export class VehicleLiveQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsLatitude()
    lat?: number;

    @IsOptional()
    @Type(() => Number)
    @IsLongitude()
    lng?: number;
}

export class LocationRejectionDto {
    @Expose() recordedAt!: string;
    @Expose() reason!: string;
}

export class LocationAckDto {
    @Expose() accepted!: number;
    @Expose() rejected!: number;

    @Expose()
    @Type(() => LocationRejectionDto)
    rejections!: LocationRejectionDto[];
}
