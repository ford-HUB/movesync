import { Transform, Type } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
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
import type { PlanStatus } from '../../../infrastructures/prisma/generated/client';
import type { SubscriptionStateFilter } from '../repositories/subscriptions-repository';

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

const trimmedList = ({ value }: { value: unknown }): unknown =>
    Array.isArray(value)
        ? (value as unknown[])
              .map((item) => (typeof item === 'string' ? item.trim() : item))
              .filter((item) => item !== '')
        : value;

export const PLAN_STATUSES = [
    'active',
    'archived',
] as const satisfies readonly PlanStatus[];

export const SUBSCRIPTION_STATES = [
    'active',
    'expiring_soon',
    'expired',
    'cancelled',
] as const satisfies readonly SubscriptionStateFilter[];

export class CreatePlanDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the plan name' })
    @MaxLength(40)
    name!: string;

    @Type(() => Number)
    @IsInt({ message: 'Enter the price in centavos' })
    @Min(0)
    @Max(100_000_000)
    priceCentavos!: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(24)
    periodMonths: number = 1;

    @Type(() => Number)
    @IsInt({ message: 'Enter the vehicle limit' })
    @Min(1)
    @Max(1000)
    vehicleLimit!: number;

    @IsArray()
    @ArrayMaxSize(12)
    @Transform(trimmedList)
    @IsString({ each: true })
    @MaxLength(80, { each: true })
    features: string[] = [];

    @IsOptional()
    @IsBoolean()
    highlighted: boolean = false;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    @Max(1000)
    sortOrder: number = 0;
}

export class UpdatePlanDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Enter the plan name' })
    @MaxLength(40)
    name?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    @Max(100_000_000)
    priceCentavos?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(24)
    periodMonths?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(1000)
    vehicleLimit?: number;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(12)
    @Transform(trimmedList)
    @IsString({ each: true })
    @MaxLength(80, { each: true })
    features?: string[];

    @IsOptional()
    @IsBoolean()
    highlighted?: boolean;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    @Max(1000)
    sortOrder?: number;

    @IsOptional()
    @IsIn(PLAN_STATUSES)
    status?: PlanStatus;
}

export class ListPlansQueryDto {
    @IsOptional()
    @Transform(
        ({ value }: { value: unknown }) => value === 'true' || value === true,
    )
    @IsBoolean()
    includeArchived: boolean = false;
}

export class ListSubscriptionsQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsUUID('4')
    planId?: string;

    @IsOptional()
    @IsIn(SUBSCRIPTION_STATES)
    state?: SubscriptionStateFilter;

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

export class AssignSubscriptionDto {
    @IsUUID('4', { message: 'Select a driver' })
    driverId!: string;

    @IsUUID('4', { message: 'Select a plan' })
    planId!: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use the YYYY-MM-DD format' })
    startsOn?: string;
}

export class ChangePlanDto {
    @IsUUID('4', { message: 'Select a plan' })
    planId!: string;
}
