import { Injectable, NotFoundException } from '@nestjs/common';
import { ClerkService } from '../../../infrastructures/clerk/clerk-service';
import { toDto } from '../../../shared/utils/to-dto';
import { SubscriptionsService } from '../../subscriptions/services/subscriptions-service';
import { TripsService } from '../../trips/services/trips-service';
import type { DriverRecord } from '../../users/repositories/users-repository';
import { UsersService } from '../../users/services/users-service';
import {
    DriverDetailDto,
    DriverListItemDto,
    ListDriversQueryDto,
    PaginatedDriversDto,
    UpdateDriverStatusDto,
} from '../dto/drivers-admin-dto';

const DRIVER_NOT_FOUND = 'Driver not found';

@Injectable()
export class DriversAdminService {
    constructor(
        private readonly users: UsersService,
        private readonly trips: TripsService,
        private readonly subscriptions: SubscriptionsService,
        private readonly clerk: ClerkService,
    ) {}

    async list(query: ListDriversQueryDto): Promise<PaginatedDriversDto> {
        const [{ items, total }, active] = await Promise.all([
            this.users.listDrivers({
                search: query.search,
                status: query.status,
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
            this.trips.listActive(),
        ]);
        const onTrip = new Set(active.map((trip) => trip.driverId));
        return toDto(PaginatedDriversDto, {
            items: items.map((driver) =>
                this.item(driver, onTrip.has(driver.id)),
            ),
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        });
    }

    async detail(id: string): Promise<DriverDetailDto> {
        const driver = await this.users.findDriver(id);
        if (!driver) throw new NotFoundException(DRIVER_NOT_FOUND);
        const [history, active, subscription] = await Promise.all([
            this.trips.listHistory({ driverId: id, skip: 0, take: 5 }),
            this.trips.findActiveByDriver(id),
            this.subscriptions.currentFor(id),
        ]);
        return toDto(DriverDetailDto, {
            ...this.item(driver, active !== null),
            birthDate: driver.birthDate
                ? driver.birthDate.toISOString().slice(0, 10)
                : null,
            subscription,
            recentTrips: history.items.map((trip) =>
                this.trips.toTripDto(trip),
            ),
            totalTrips: history.total,
        });
    }

    async updateStatus(
        id: string,
        dto: UpdateDriverStatusDto,
    ): Promise<DriverDetailDto> {
        const driver = await this.users.findDriver(id);
        if (!driver) throw new NotFoundException(DRIVER_NOT_FOUND);
        if (dto.status === 'suspended') {
            const active = await this.trips.findActiveByDriver(id);
            if (active) {
                await this.trips.close(
                    active.id,
                    'cancelled',
                    `Driver suspended: ${dto.reason}`,
                );
            }
        }
        await this.users.setStatus(id, dto.status);
        if (dto.status === 'suspended') {
            await this.clerk.revokeAllSessions(driver.clerkUserId);
        }
        return this.detail(id);
    }

    private item(driver: DriverRecord, onTrip: boolean) {
        return toDto(DriverListItemDto, {
            ...driver,
            onTrip,
            application: driver.driverApplications[0] ?? null,
        });
    }
}
