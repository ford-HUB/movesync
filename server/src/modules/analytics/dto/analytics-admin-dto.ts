import { Expose, Type } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class AnalyticsRangeQueryDto {
    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    from?: string;

    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    to?: string;
}

export class OccupancyCountsDto {
    @Expose() available!: number;
    @Expose() nearlyFull!: number;
    @Expose() full!: number;
}

export class OverviewDto {
    @Expose() totalDrivers!: number;
    @Expose() totalVehicles!: number;
    @Expose() activeRoutes!: number;
    @Expose() activeTrips!: number;
    @Expose() pendingDriverRequests!: number;
    @Expose() pendingVehicleRequests!: number;
    @Expose() correctionRequests!: number;
    @Expose() driversWithoutSubscription!: number;

    @Expose()
    @Type(() => OccupancyCountsDto)
    liveOccupancy!: OccupancyCountsDto;
}

export class KpiDto {
    @Expose() value!: number;
    @Expose() previous!: number;
    @Expose() changePercent!: number | null;
}

export class RouteTripsDto {
    @Expose() routeId!: string;
    @Expose() code!: string;
    @Expose() name!: string;
    @Expose() trips!: number;
}

export class TripAnalyticsDto {
    @Expose() from!: string;
    @Expose() to!: string;

    @Expose() @Type(() => KpiDto) totalTrips!: KpiDto;
    @Expose() @Type(() => KpiDto) estimatedPassengers!: KpiDto;
    @Expose() @Type(() => KpiDto) totalDistanceKm!: KpiDto;
    @Expose() @Type(() => KpiDto) onTimeRate!: KpiDto;

    @Expose()
    @Type(() => RouteTripsDto)
    tripsByRoute!: RouteTripsDto[];

    @Expose()
    @Type(() => OccupancyCountsDto)
    occupancyDistribution!: OccupancyCountsDto;
}
