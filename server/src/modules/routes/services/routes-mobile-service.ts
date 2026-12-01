import { Injectable, NotFoundException } from '@nestjs/common';
import { toDto } from '../../../shared/utils/to-dto';
import {
    NearbyStopDto,
    NetworkLineDto,
    RouteDetailDto,
    RouteSummaryDto,
} from '../dto/route-response-dto';
import {
    ListActiveRoutesQueryDto,
    NearbyStopsQueryDto,
} from '../dto/routes-mobile-dto';
import { RoutesRepository } from '../repositories/routes-repository';
import { ROUTE_NOT_FOUND, RoutesService } from './routes-service';

@Injectable()
export class RoutesMobileService {
    constructor(
        private readonly routes: RoutesRepository,
        private readonly domain: RoutesService,
    ) {}

    async listActive(
        query: ListActiveRoutesQueryDto,
    ): Promise<RouteSummaryDto[]> {
        const records = await this.routes.list({
            status: 'active',
            vehicleType: query.vehicleType,
        });
        return records
            .filter((record) => record._count.stops >= 2)
            .map((record) => this.domain.summary(record));
    }

    async detail(id: string): Promise<RouteDetailDto> {
        const route = await this.domain.detail(id);
        if (route.status !== 'active') {
            throw new NotFoundException(ROUTE_NOT_FOUND);
        }
        return route;
    }

    async network(): Promise<NetworkLineDto[]> {
        const routes = (await this.routes.listActiveWithStops()).filter(
            (route) => route.stops.length >= 2,
        );
        const paths = await this.routes.findPaths(
            routes.map((route) => route.id),
        );
        return routes
            .map((route) =>
                toDto(NetworkLineDto, {
                    ...route,
                    path: paths.get(route.id) ?? [],
                }),
            )
            .filter((line) => line.path.length >= 2);
    }

    async nearbyStops(query: NearbyStopsQueryDto): Promise<NearbyStopDto[]> {
        const rows = await this.routes.nearbyStops(
            { lat: query.lat, lng: query.lng },
            query.radius,
            query.limit,
        );
        return rows.map((row) => toDto(NearbyStopDto, row));
    }
}
