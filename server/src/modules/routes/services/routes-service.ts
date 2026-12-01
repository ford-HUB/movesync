import {
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import type {
    RouteStop,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import type { LatLng } from '../../../shared/types/lat-lng';
import { toDto } from '../../../shared/utils/to-dto';
import { RouteDetailDto, RouteSummaryDto } from '../dto/route-response-dto';
import {
    RouteDetailRecord,
    RouteMatch,
    RoutesRepository,
    RouteSummaryRecord,
} from '../repositories/routes-repository';

const JEEPNEY_FAMILY: readonly VehicleType[] = ['jeepney', 'modern_jeepney'];

export const ROUTE_NOT_FOUND = 'Route not found';

export function servesVehicleType(
    routeType: VehicleType,
    vehicleType: VehicleType,
): boolean {
    if (routeType === vehicleType) return true;
    return (
        JEEPNEY_FAMILY.includes(routeType) &&
        JEEPNEY_FAMILY.includes(vehicleType)
    );
}

@Injectable()
export class RoutesService {
    constructor(private readonly routes: RoutesRepository) {}

    summary(record: RouteSummaryRecord): RouteSummaryDto {
        return toDto(RouteSummaryDto, {
            ...record,
            stopCount: record._count.stops,
            vehicleCount: record._count.vehicles,
        });
    }

    async detail(id: string): Promise<RouteDetailDto> {
        const record = await this.routes.findDetail(id);
        if (!record) throw new NotFoundException(ROUTE_NOT_FOUND);
        return this.toDetail(record, await this.routes.findPath(id));
    }

    toDetail(record: RouteDetailRecord, path: LatLng[]): RouteDetailDto {
        return toDto(RouteDetailDto, {
            ...record,
            stopCount: record._count.stops,
            vehicleCount: record._count.vehicles,
            path,
        });
    }

    async findStops(routeId: string): Promise<RouteStop[]> {
        const record = await this.routes.findDetail(routeId);
        return record?.stops ?? [];
    }

    matchPoint(routeId: string, point: LatLng): Promise<RouteMatch | null> {
        return this.routes.matchPoint(routeId, point);
    }

    pathBetween(
        routeId: string,
        fromMeters: number,
        toMeters: number,
    ): Promise<LatLng[]> {
        return this.routes.pathBetween(routeId, fromMeters, toMeters);
    }

    findPaths(routeIds: string[]): Promise<Map<string, LatLng[]>> {
        return this.routes.findPaths(routeIds);
    }

    countActive(): Promise<number> {
        return this.routes.countByStatus('active');
    }

    async assertAssignable(
        routeId: string,
        vehicleType: VehicleType,
    ): Promise<void> {
        const record = await this.routes.findDetail(routeId);
        if (!record) throw new NotFoundException(ROUTE_NOT_FOUND);
        const blockers: string[] = [];
        if (record.status !== 'active') blockers.push('The route is inactive');
        if (!servesVehicleType(record.vehicleType, vehicleType)) {
            blockers.push(
                `This route is for ${record.vehicleType.replace('_', ' ')} vehicles`,
            );
        }
        if (record.stops.length < 2)
            blockers.push('The route has no stops yet');
        if (!(await this.routes.hasPath(routeId))) {
            blockers.push('The route has no path yet');
        }
        if (blockers.length > 0) {
            throw new UnprocessableEntityException({
                message: 'This route cannot be assigned yet',
                errors: blockers.map((message) => ({
                    path: 'routeId',
                    message,
                })),
            });
        }
    }
}
