import { Injectable, NotFoundException } from '@nestjs/common';
import type { LatLng } from '../../../shared/types/lat-lng';
import { toDto } from '../../../shared/utils/to-dto';
import { RoutesService } from '../../routes/services/routes-service';
import {
    LiveVehicleDto,
    TripLiveDetailDto,
} from '../../trips/dto/trip-response-dto';
import type { TripLiveRecord } from '../../trips/repositories/trips-repository';
import { TripsService } from '../../trips/services/trips-service';
import { SearchVehiclesQueryDto } from '../dto/tracking-dto';
import { TrackingRepository } from '../repositories/tracking-repository';

const PREDICTION_AHEAD_METERS = 5_000;
const TRAVELED_PATH_LIMIT = 2_000;

@Injectable()
export class TrackingLiveService {
    constructor(
        private readonly trips: TripsService,
        private readonly routes: RoutesService,
        private readonly tracking: TrackingRepository,
    ) {}

    async fleet(routeId?: string): Promise<LiveVehicleDto[]> {
        const active = await this.trips.listActive(routeId);
        return active.map((trip) => this.trips.toLive(trip));
    }

    async search(query: SearchVehiclesQueryDto): Promise<LiveVehicleDto[]> {
        const point =
            query.lat !== undefined && query.lng !== undefined
                ? { lat: query.lat, lng: query.lng }
                : null;
        const text = query.query?.toLowerCase();
        const vehicles = (await this.trips.listActive(query.routeId))
            .filter((trip) => !query.type || trip.vehicle.type === query.type)
            .filter(
                (trip) =>
                    !query.occupancy || trip.occupancy === query.occupancy,
            )
            .filter(
                (trip) =>
                    !text ||
                    [
                        trip.vehicle.plateNumber,
                        trip.route.code,
                        trip.route.name,
                        trip.route.origin,
                        trip.route.destination,
                        ...trip.route.stops.map((stop) => stop.name),
                    ].some((value) => value.toLowerCase().includes(text)),
            )
            .map((trip) =>
                this.trips.toLive(trip, point ? { point } : undefined),
            )
            .filter(
                (vehicle) =>
                    !point ||
                    (vehicle.distanceFromQueryMeters !== null &&
                        vehicle.distanceFromQueryMeters <= query.radius),
            );

        const big = Number.POSITIVE_INFINITY;
        return vehicles.sort((a, b) =>
            query.sort === 'eta'
                ? (a.etaToQueryStopSeconds ?? a.etaToNextStopSeconds ?? big) -
                  (b.etaToQueryStopSeconds ?? b.etaToNextStopSeconds ?? big)
                : (a.distanceFromQueryMeters ?? big) -
                  (b.distanceFromQueryMeters ?? big),
        );
    }

    async byVehicle(
        vehicleId: string,
        point?: LatLng,
    ): Promise<TripLiveDetailDto> {
        const trip = await this.trips.findActiveByVehicle(vehicleId);
        if (!trip) {
            throw new NotFoundException(
                'This vehicle is not on a trip right now',
            );
        }
        return this.detail(trip, point);
    }

    async byTrip(tripId: string, point?: LatLng): Promise<TripLiveDetailDto> {
        return this.detail(await this.trips.findLive(tripId), point);
    }

    private async detail(
        trip: TripLiveRecord,
        point?: LatLng,
    ): Promise<TripLiveDetailDto> {
        const [traveledPath, predictedPath] = await Promise.all([
            this.tracking.traveledPath(trip.id, TRAVELED_PATH_LIMIT),
            trip.status === 'active' && trip.lastAlongMeters !== null
                ? this.routes.pathBetween(
                      trip.routeId,
                      trip.lastAlongMeters,
                      trip.lastAlongMeters + PREDICTION_AHEAD_METERS,
                  )
                : Promise.resolve([]),
        ]);
        return toDto(TripLiveDetailDto, {
            vehicle: this.trips.toLive(trip, point ? { point } : undefined),
            eta: this.trips.toEta(trip),
            traveledPath,
            predictedPath,
        });
    }
}
