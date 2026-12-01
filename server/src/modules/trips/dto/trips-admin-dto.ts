import { Transform, Type } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    IsUUID,
    Matches,
    Max,
    MaxLength,
    Min,
    MinLength,
} from 'class-validator';
import type { TripStatus } from '../../../infrastructures/prisma/generated/client';

export const TRIP_STATUSES = [
    'active',
    'completed',
    'cancelled',
] as const satisfies readonly TripStatus[];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class ListTripsQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn(TRIP_STATUSES, { message: 'Select a valid status' })
    status?: TripStatus;

    @IsOptional()
    @IsUUID('4')
    routeId?: string;

    @IsOptional()
    @IsUUID('4')
    driverId?: string;

    @IsOptional()
    @IsUUID('4')
    vehicleId?: string;

    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    from?: string;

    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    to?: string;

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
    pageSize: number = 20;
}

export class CancelTripDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(5, { message: 'Give a reason of at least 5 characters' })
    @MaxLength(300)
    reason!: string;
}
