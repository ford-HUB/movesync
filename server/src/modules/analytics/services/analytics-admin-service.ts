import { BadRequestException, Injectable } from '@nestjs/common';
import { toDto } from '../../../shared/utils/to-dto';
import { RoutesService } from '../../routes/services/routes-service';
import { SubscriptionsService } from '../../subscriptions/services/subscriptions-service';
import { TripsService } from '../../trips/services/trips-service';
import { UsersService } from '../../users/services/users-service';
import { VehiclesService } from '../../vehicles/services/vehicles-service';
import {
    AnalyticsRangeQueryDto,
    OverviewDto,
    TripAnalyticsDto,
} from '../dto/analytics-admin-dto';
import {
    AnalyticsRepository,
    PeriodTotals,
} from '../repositories/analytics-repository';

const MANILA_OFFSET = '+08:00';
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;

const manilaDate = (date: Date) =>
    new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

const startOfManilaDay = (date: string) =>
    new Date(`${date}T00:00:00${MANILA_OFFSET}`);

const kpi = (value: number, previous: number) => ({
    value,
    previous,
    changePercent:
        previous === 0
            ? null
            : Math.round(((value - previous) / previous) * 1000) / 10,
});

const onTimeRate = (totals: PeriodTotals) =>
    totals.ratedTrips === 0
        ? 0
        : Math.round((totals.onTimeTrips / totals.ratedTrips) * 1000) / 10;

@Injectable()
export class AnalyticsAdminService {
    constructor(
        private readonly analytics: AnalyticsRepository,
        private readonly users: UsersService,
        private readonly vehicles: VehiclesService,
        private readonly routes: RoutesService,
        private readonly trips: TripsService,
        private readonly subscriptions: SubscriptionsService,
    ) {}

    async overview(): Promise<OverviewDto> {
        const [
            totalDrivers,
            totalVehicles,
            activeRoutes,
            activeTrips,
            pending,
            corrections,
            withoutSubscription,
            occupancy,
        ] = await Promise.all([
            this.users.countByRole('driver'),
            this.vehicles.countActive(),
            this.routes.countActive(),
            this.trips.countActive(),
            this.analytics.pendingApplications(),
            this.analytics.correctionApplications(),
            this.subscriptions.countDriversWithoutSubscription(),
            this.trips.activeOccupancyCounts(),
        ]);
        return toDto(OverviewDto, {
            totalDrivers,
            totalVehicles,
            activeRoutes,
            activeTrips,
            pendingDriverRequests: pending,
            pendingVehicleRequests: pending,
            correctionRequests: corrections,
            driversWithoutSubscription: withoutSubscription,
            liveOccupancy: {
                available: occupancy.available,
                nearlyFull: occupancy.nearly_full,
                full: occupancy.full,
            },
        });
    }

    async tripAnalytics(
        query: AnalyticsRangeQueryDto,
    ): Promise<TripAnalyticsDto> {
        const toDay = query.to ?? manilaDate(new Date());
        const fromDay =
            query.from ??
            manilaDate(
                new Date(
                    startOfManilaDay(toDay).getTime() -
                        (DEFAULT_RANGE_DAYS - 1) * DAY_MS,
                ),
            );
        const from = startOfManilaDay(fromDay);
        const to = new Date(startOfManilaDay(toDay).getTime() + DAY_MS);
        if (from >= to) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [
                    {
                        path: 'to',
                        message:
                            'The end date must be on or after the start date',
                    },
                ],
            });
        }
        const span = to.getTime() - from.getTime();
        const previousFrom = new Date(from.getTime() - span);

        const [current, previous, byRoute, distribution] = await Promise.all([
            this.analytics.periodTotals(from, to),
            this.analytics.periodTotals(previousFrom, from),
            this.analytics.tripsByRoute(from, to),
            this.analytics.occupancyDistribution(from, to),
        ]);
        const count = (key: 'available' | 'nearly_full' | 'full') =>
            distribution.find((row) => row.occupancy === key)?.trips ?? 0;

        return toDto(TripAnalyticsDto, {
            from: fromDay,
            to: toDay,
            totalTrips: kpi(current.totalTrips, previous.totalTrips),
            estimatedPassengers: kpi(
                current.estimatedPassengers,
                previous.estimatedPassengers,
            ),
            totalDistanceKm: kpi(
                Math.round(current.distanceMeters / 100) / 10,
                Math.round(previous.distanceMeters / 100) / 10,
            ),
            onTimeRate: kpi(onTimeRate(current), onTimeRate(previous)),
            tripsByRoute: byRoute,
            occupancyDistribution: {
                available: count('available'),
                nearlyFull: count('nearly_full'),
                full: count('full'),
            },
        });
    }
}
