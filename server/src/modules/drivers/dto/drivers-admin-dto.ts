import { Expose, Transform, Type } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    MinLength,
    ValidateIf,
} from 'class-validator';
import type {
    AccountStatus,
    ApplicationStatus,
    VehicleStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { DriverSubscriptionDto } from '../../subscriptions/dto/subscription-response-dto';
import { TripDto } from '../../trips/dto/trip-response-dto';

export const ACCOUNT_STATUSES = [
    'active',
    'suspended',
] as const satisfies readonly AccountStatus[];

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class ListDriversQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn(ACCOUNT_STATUSES)
    status?: AccountStatus;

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

export class UpdateDriverStatusDto {
    @IsIn(ACCOUNT_STATUSES, { message: 'Select a valid status' })
    status!: AccountStatus;

    @ValidateIf((dto: UpdateDriverStatusDto) => dto.status === 'suspended')
    @Transform(trimmed)
    @IsString({ message: 'Give a reason for the suspension' })
    @MinLength(5, { message: 'Give a reason of at least 5 characters' })
    @MaxLength(300)
    reason?: string;
}

export class DriverRouteDto {
    @Expose() id!: string;
    @Expose() code!: string;
    @Expose() name!: string;
}

export class DriverVehicleDto {
    @Expose() id!: string;
    @Expose() type!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() status!: VehicleStatus;
    @Expose() capacity!: number;

    @Expose()
    @Type(() => DriverRouteDto)
    route!: DriverRouteDto | null;
}

export class DriverApplicationRefDto {
    @Expose() id!: string;
    @Expose() number!: number;
    @Expose() status!: ApplicationStatus;
    @Expose() submittedAt!: Date;
}

export class DriverListItemDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
    @Expose() email!: string | null;
    @Expose() phone!: string | null;
    @Expose() status!: AccountStatus;
    @Expose() createdAt!: Date;
    @Expose() onTrip!: boolean;

    @Expose()
    @Type(() => DriverVehicleDto)
    vehicle!: DriverVehicleDto | null;

    @Expose()
    @Type(() => DriverApplicationRefDto)
    application!: DriverApplicationRefDto | null;
}

export class PaginatedDriversDto {
    @Expose()
    @Type(() => DriverListItemDto)
    items!: DriverListItemDto[];

    @Expose() page!: number;
    @Expose() pageSize!: number;
    @Expose() total!: number;
    @Expose() totalPages!: number;
}

export class DriverDetailDto extends DriverListItemDto {
    @Expose() birthDate!: string | null;

    @Expose()
    @Type(() => DriverSubscriptionDto)
    subscription!: DriverSubscriptionDto | null;

    @Expose()
    @Type(() => TripDto)
    recentTrips!: TripDto[];

    @Expose() totalTrips!: number;
}
