import { Transform, Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsIn,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
    ValidateNested,
} from 'class-validator';
import type {
    RouteStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { LatLngInputDto } from '../../../shared/dto/lat-lng-dto';

export const ROUTE_STATUSES = [
    'active',
    'inactive',
] as const satisfies readonly RouteStatus[];

export const ROUTE_VEHICLE_TYPES = [
    'jeepney',
    'modern_jeepney',
    'bus',
    'uv_express',
] as const satisfies readonly VehicleType[];

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

const upperTrimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value;

const ROUTE_CODE = /^[A-Z0-9-]{1,10}$/;
const ROUTE_CODE_MESSAGE = 'Use 1-10 letters, numbers or dashes (e.g. 04B)';

export class ListRoutesQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn(ROUTE_STATUSES, { message: 'Select a valid status' })
    status?: RouteStatus;

    @IsOptional()
    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    vehicleType?: VehicleType;
}

export class CreateRouteDto {
    @Transform(upperTrimmed)
    @Matches(ROUTE_CODE, { message: ROUTE_CODE_MESSAGE })
    code!: string;

    @Transform(trimmed)
    @IsString()
    @MinLength(3, { message: 'Enter the route name' })
    @MaxLength(100)
    name!: string;

    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    vehicleType!: VehicleType;

    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the origin' })
    @MaxLength(100)
    origin!: string;

    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the destination' })
    @MaxLength(100)
    destination!: string;

    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    direction?: string;
}

export class UpdateRouteDto {
    @IsOptional()
    @Transform(upperTrimmed)
    @Matches(ROUTE_CODE, { message: ROUTE_CODE_MESSAGE })
    code?: string;

    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MinLength(3, { message: 'Enter the route name' })
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsIn(ROUTE_VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    vehicleType?: VehicleType;

    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the origin' })
    @MaxLength(100)
    origin?: string;

    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the destination' })
    @MaxLength(100)
    destination?: string;

    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    direction?: string;

    @IsOptional()
    @IsIn(ROUTE_STATUSES, { message: 'Select a valid status' })
    status?: RouteStatus;
}

export class RouteStopInputDto extends LatLngInputDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the stop name' })
    @MaxLength(100)
    name!: string;
}

export class SetRouteStopsDto {
    @IsArray()
    @ArrayMinSize(2, { message: 'A route needs at least 2 stops' })
    @ArrayMaxSize(200)
    @ValidateNested({ each: true })
    @Type(() => RouteStopInputDto)
    stops!: RouteStopInputDto[];
}

export class SetRoutePathDto {
    @IsArray()
    @ArrayMinSize(2, { message: 'Draw at least 2 points' })
    @ArrayMaxSize(5000)
    @ValidateNested({ each: true })
    @Type(() => LatLngInputDto)
    points!: LatLngInputDto[];
}
