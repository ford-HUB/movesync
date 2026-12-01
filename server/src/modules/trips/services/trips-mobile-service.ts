import { Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { PaginatedTripsDto, TripDto } from '../dto/trip-response-dto';
import {
    EndTripDto,
    TripHistoryQueryDto,
    UpdateOccupancyDto,
} from '../dto/trips-mobile-dto';
import { TRIP_NOT_FOUND, TripsService } from './trips-service';

@Injectable()
export class TripsMobileService {
    constructor(private readonly trips: TripsService) {}

    async start(driver: User): Promise<TripDto> {
        return this.trips.toTripDto(await this.trips.start(driver));
    }

    async active(driver: User): Promise<TripDto | null> {
        const trip = await this.trips.findActiveByDriver(driver.id);
        return trip ? this.trips.toTripDto(trip) : null;
    }

    async mine(
        driver: User,
        query: TripHistoryQueryDto,
    ): Promise<PaginatedTripsDto> {
        const { items, total } = await this.trips.listHistory({
            driverId: driver.id,
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });
        return toDto(PaginatedTripsDto, {
            items: items.map((item) => this.trips.toTripDto(item)),
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        });
    }

    async detail(driver: User, id: string): Promise<TripDto> {
        const trip = await this.trips.findLive(id);
        if (trip.driverId !== driver.id) {
            throw new NotFoundException(TRIP_NOT_FOUND);
        }
        return this.trips.toTripDto(trip);
    }

    async end(driver: User, id: string, dto: EndTripDto): Promise<TripDto> {
        return this.trips.toTripDto(
            await this.trips.end(driver, id, {
                status: dto.finalOccupancy,
                count: dto.finalCount,
            }),
        );
    }

    async updateOccupancy(
        driver: User,
        id: string,
        dto: UpdateOccupancyDto,
    ): Promise<TripDto> {
        return this.trips.toTripDto(
            await this.trips.updateOccupancy(driver, id, dto),
        );
    }
}
