import { Expose, Type } from 'class-transformer';
import type {
    PlanStatus,
    SubscriptionStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';

export type SubscriptionState =
    'active' | 'expiring_soon' | 'expired' | 'cancelled' | 'scheduled';

export class PlanDto {
    @Expose() id!: string;
    @Expose() name!: string;
    @Expose() priceCentavos!: number;
    @Expose() periodMonths!: number;
    @Expose() vehicleLimit!: number;
    @Expose() features!: string[];
    @Expose() highlighted!: boolean;
    @Expose() sortOrder!: number;
    @Expose() status!: PlanStatus;
    @Expose() activeSubscribers!: number;
}

export class SubscriptionVehicleDto {
    @Expose() id!: string;
    @Expose() plateNumber!: string;
    @Expose() type!: VehicleType;
}

export class SubscriptionDriverDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
    @Expose() phone!: string | null;
    @Expose() email!: string | null;

    @Expose()
    @Type(() => SubscriptionVehicleDto)
    vehicle!: SubscriptionVehicleDto | null;
}

export class SubscriptionPlanSummaryDto {
    @Expose() id!: string;
    @Expose() name!: string;
    @Expose() priceCentavos!: number;
    @Expose() periodMonths!: number;
}

export class DriverSubscriptionDto {
    @Expose() id!: string;
    @Expose() status!: SubscriptionStatus;
    @Expose() state!: SubscriptionState;
    @Expose() startsAt!: Date;
    @Expose() endsAt!: Date;
    @Expose() daysLeft!: number;
    @Expose() cancelledAt!: Date | null;

    @Expose()
    @Type(() => SubscriptionPlanSummaryDto)
    plan!: SubscriptionPlanSummaryDto;

    @Expose()
    @Type(() => SubscriptionDriverDto)
    driver!: SubscriptionDriverDto;
}

export class PaginatedSubscriptionsDto {
    @Expose()
    @Type(() => DriverSubscriptionDto)
    items!: DriverSubscriptionDto[];

    @Expose() page!: number;
    @Expose() pageSize!: number;
    @Expose() total!: number;
    @Expose() totalPages!: number;
}

export class MySubscriptionDto {
    @Expose()
    @Type(() => DriverSubscriptionDto)
    subscription!: DriverSubscriptionDto | null;

    @Expose() canStartTrips!: boolean;
}
