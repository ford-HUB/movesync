import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../infrastructures/prisma/generated/client';
import { RouteDetailDto, RouteSummaryDto } from '../dto/route-response-dto';
import {
    CreateRouteDto,
    ListRoutesQueryDto,
    SetRoutePathDto,
    SetRouteStopsDto,
    UpdateRouteDto,
} from '../dto/routes-admin-dto';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { RoutesRepository } from '../repositories/routes-repository';
import { ROUTE_NOT_FOUND, RoutesService } from './routes-service';

const DUPLICATE_ROUTE = 'A route with this code and name already exists';

const isPrismaError = (error: unknown, code: string) =>
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code;

@Injectable()
export class RoutesAdminService {
    constructor(
        private readonly routes: RoutesRepository,
        private readonly domain: RoutesService,
        private readonly notifications: NotificationsService,
    ) {}

    private async announce(
        route: RouteDetailDto,
        type: 'new_route' | 'route_updated',
    ): Promise<void> {
        if (route.status !== 'active' || route.stops.length < 2) return;
        await this.notifications.notifyCommuters({
            type,
            title:
                type === 'new_route'
                    ? `New route: ${route.code} ${route.name}`
                    : `Route update: ${route.code} ${route.name}`,
            body:
                type === 'new_route'
                    ? `${route.origin} → ${route.destination} is now available.`
                    : 'Its stops or path changed. Check the route before you ride.',
            metadata: { routeId: route.id },
        });
    }

    async list(query: ListRoutesQueryDto): Promise<RouteSummaryDto[]> {
        const records = await this.routes.list(query);
        return records.map((record) => this.domain.summary(record));
    }

    detail(id: string): Promise<RouteDetailDto> {
        return this.domain.detail(id);
    }

    async create(dto: CreateRouteDto): Promise<RouteDetailDto> {
        try {
            const record = await this.routes.create({
                ...dto,
                direction: dto.direction || null,
            });
            return await this.domain.detail(record.id);
        } catch (error) {
            if (isPrismaError(error, 'P2002')) {
                throw new ConflictException(DUPLICATE_ROUTE);
            }
            throw error;
        }
    }

    async update(id: string, dto: UpdateRouteDto): Promise<RouteDetailDto> {
        const before = await this.routes.findDetail(id);
        try {
            await this.routes.update(id, {
                ...dto,
                direction:
                    dto.direction === undefined
                        ? undefined
                        : dto.direction || null,
            });
        } catch (error) {
            if (isPrismaError(error, 'P2025')) {
                throw new NotFoundException(ROUTE_NOT_FOUND);
            }
            if (isPrismaError(error, 'P2002')) {
                throw new ConflictException(DUPLICATE_ROUTE);
            }
            throw error;
        }
        const route = await this.domain.detail(id);
        if (before?.status !== 'active' && route.status === 'active') {
            await this.announce(route, 'new_route');
        }
        return route;
    }

    async setStops(id: string, dto: SetRouteStopsDto): Promise<RouteDetailDto> {
        await this.ensureExists(id);
        await this.routes.replaceStops(id, dto.stops);
        if (await this.routes.hasPath(id)) {
            await this.routes.recomputeStopDistances(id);
        } else {
            await this.routes.setPath(id, dto.stops);
        }
        const route = await this.domain.detail(id);
        await this.announce(route, 'route_updated');
        return route;
    }

    async setPath(id: string, dto: SetRoutePathDto): Promise<RouteDetailDto> {
        await this.ensureExists(id);
        await this.routes.setPath(id, dto.points);
        const route = await this.domain.detail(id);
        await this.announce(route, 'route_updated');
        return route;
    }

    private async ensureExists(id: string): Promise<void> {
        if (!(await this.routes.findDetail(id))) {
            throw new NotFoundException(ROUTE_NOT_FOUND);
        }
    }
}
