import { Expose, Type } from 'class-transformer';
import type {
    OccupancyStatus,
    TrackingStatus,
    TripStatus,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { LatLngDto } from '../../../shared/dto/lat-lng-dto';

export class TripVehicleDto {
    @Expose() id!: string;
    @Expose() type!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() capacity!: number;
    @Expose() make!: string;
    @Expose() model!: string;
    @Expose() color!: string | null;
}

export class TripRouteDto {
    @Expose() id!: string;
    @Expose() code!: string;
    @Expose() name!: string;
    @Expose() origin!: string;
    @Expose() destination!: string;
    @Expose() direction!: string | null;
}

export class TripDriverDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
}

export class TripDto {
    @Expose() id!: string;
    @Expose() number!: number;
    @Expose() status!: TripStatus;
    @Expose() startedAt!: Date;
    @Expose() endedAt!: Date | null;
    @Expose() endReason!: string | null;
    @Expose() durationSeconds!: number;
    @Expose() distanceMeters!: number;
    @Expose() occupancy!: OccupancyStatus;
    @Expose() occupancyCount!: number | null;
    @Expose() peakOccupancy!: OccupancyStatus;
    @Expose() trackingStatus!: TrackingStatus;
    @Expose() offRoute!: boolean;

    @Expose()
    @Type(() => TripVehicleDto)
    vehicle!: TripVehicleDto;

    @Expose()
    @Type(() => TripRouteDto)
    route!: TripRouteDto;

    @Expose()
    @Type(() => TripDriverDto)
    driver!: TripDriverDto;
}

export class PaginatedTripsDto {
    @Expose()
    @Type(() => TripDto)
    items!: TripDto[];

    @Expose() page!: number;
    @Expose() pageSize!: number;
    @Expose() total!: number;
    @Expose() totalPages!: number;
}

export class StopEtaDto {
    @Expose() stopId!: string;
    @Expose() sequence!: number;
    @Expose() name!: string;
    @Expose() distanceMeters!: number;
    @Expose() etaSeconds!: number;
}

export class LiveVehicleDto {
    @Expose() tripId!: string;
    @Expose() vehicleId!: string;
    @Expose() type!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() capacity!: number;
    @Expose() modelId!: string | null;
    @Expose() routeId!: string;
    @Expose() routeCode!: string;
    @Expose() routeName!: string;
    @Expose() destination!: string;
    @Expose() direction!: string | null;
    @Expose() driverName!: string;
    @Expose() status!: TripStatus;
    @Expose() occupancy!: OccupancyStatus;
    @Expose() occupancyCount!: number | null;
    @Expose() trackingStatus!: TrackingStatus;
    @Expose() offRoute!: boolean;
    @Expose() startedAt!: Date;
    @Expose() lastRecordedAt!: Date | null;
    @Expose() heading!: number | null;
    @Expose() speedMps!: number | null;
    @Expose() alongMeters!: number | null;
    @Expose() nextStopName!: string | null;
    @Expose() etaToNextStopSeconds!: number | null;
    @Expose() distanceFromQueryMeters!: number | null;
    @Expose() etaToQueryStopSeconds!: number | null;
    @Expose() queryStopName!: string | null;

    @Expose()
    @Type(() => LatLngDto)
    position!: LatLngDto | null;
}

export class TripEtaDto {
    @Expose() tripId!: string;
    @Expose() vehicleId!: string;
    @Expose() currentStopSequence!: number | null;

    @Expose()
    @Type(() => StopEtaDto)
    stops!: StopEtaDto[];
}

export class TripLiveDetailDto {
    @Expose()
    @Type(() => LiveVehicleDto)
    vehicle!: LiveVehicleDto;

    @Expose()
    @Type(() => TripEtaDto)
    eta!: TripEtaDto;

    @Expose()
    @Type(() => LatLngDto)
    traveledPath!: LatLngDto[];

    @Expose()
    @Type(() => LatLngDto)
    predictedPath!: LatLngDto[];
}
