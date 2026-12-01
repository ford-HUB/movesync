import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { OccupancyStatus } from '../../../infrastructures/prisma/generated/client';

export const OCCUPANCY_STATUSES = [
    'available',
    'nearly_full',
    'full',
] as const satisfies readonly OccupancyStatus[];

export class UpdateOccupancyDto {
    @IsIn(OCCUPANCY_STATUSES, { message: 'Select the occupancy status' })
    status!: OccupancyStatus;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Passenger count must be a whole number' })
    @Min(0, { message: 'Passenger count cannot be negative' })
    @Max(200)
    count?: number;
}

export class EndTripDto {
    @IsOptional()
    @IsIn(OCCUPANCY_STATUSES, { message: 'Select the final occupancy' })
    finalOccupancy?: OccupancyStatus;

    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Passenger count must be a whole number' })
    @Min(0)
    @Max(200)
    finalCount?: number;
}

export class TripHistoryQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    pageSize: number = 20;
}
