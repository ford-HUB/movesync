import { Expose, Type } from 'class-transformer';
import type {
    RouteStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { LatLngDto } from '../../../shared/dto/lat-lng-dto';

export class RouteStopDto {
    @Expose()
    id!: string;

    @Expose()
    sequence!: number;

    @Expose()
    name!: string;

    @Expose()
    lat!: number;

    @Expose()
    lng!: number;

    @Expose()
    distanceAlongMeters!: number;
}

export class RouteSummaryDto {
    @Expose()
    id!: string;

    @Expose()
    code!: string;

    @Expose()
    name!: string;

    @Expose()
    vehicleType!: VehicleType;

    @Expose()
    origin!: string;

    @Expose()
    destination!: string;

    @Expose()
    direction!: string | null;

    @Expose()
    status!: RouteStatus;

    @Expose()
    distanceMeters!: number;

    @Expose()
    stopCount!: number;

    @Expose()
    vehicleCount!: number;

    @Expose()
    createdAt!: Date;

    @Expose()
    updatedAt!: Date;
}

export class RouteDetailDto extends RouteSummaryDto {
    @Expose()
    @Type(() => RouteStopDto)
    stops!: RouteStopDto[];

    @Expose()
    @Type(() => LatLngDto)
    path!: LatLngDto[];
}

export class NetworkLineDto {
    @Expose()
    id!: string;

    @Expose()
    code!: string;

    @Expose()
    name!: string;

    @Expose()
    vehicleType!: VehicleType;

    @Expose()
    origin!: string;

    @Expose()
    destination!: string;

    @Expose()
    direction!: string | null;

    @Expose()
    distanceMeters!: number;

    @Expose()
    @Type(() => RouteStopDto)
    stops!: RouteStopDto[];

    @Expose()
    @Type(() => LatLngDto)
    path!: LatLngDto[];
}

export class NearbyStopDto {
    @Expose()
    id!: string;

    @Expose()
    name!: string;

    @Expose()
    lat!: number;

    @Expose()
    lng!: number;

    @Expose()
    routeId!: string;

    @Expose()
    routeCode!: string;

    @Expose()
    routeName!: string;

    @Expose()
    vehicleType!: VehicleType;

    @Expose()
    distanceMeters!: number;
}
