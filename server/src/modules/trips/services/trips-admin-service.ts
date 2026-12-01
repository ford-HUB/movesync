import { BadRequestException, Injectable } from '@nestjs/common';
import { toDto } from '../../../shared/utils/to-dto';
import { PaginatedTripsDto, TripDto } from '../dto/trip-response-dto';
import { CancelTripDto, ListTripsQueryDto } from '../dto/trips-admin-dto';
import { TripsService } from './trips-service';

const MANILA_OFFSET = '+08:00';
const DAY_MS = 24 * 60 * 60 * 1000;

const manilaStartOfDay = (date: string) =>
    new Date(`${date}T00:00:00${MANILA_OFFSET}`);

@Injectable()
export class TripsAdminService {
    constructor(private readonly trips: TripsService) {}

    async list(query: ListTripsQueryDto): Promise<PaginatedTripsDto> {
        const startedFrom = query.from
            ? manilaStartOfDay(query.from)
            : undefined;
        const startedBefore = query.to
            ? new Date(manilaStartOfDay(query.to).getTime() + DAY_MS)
            : undefined;
        if (startedFrom && startedBefore && startedFrom >= startedBefore) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [
                    {
                        path: 'to',
                        message:
                            'The end date must be on or after the start date',
                    },
                ],
            });
        }
        const { items, total } = await this.trips.listHistory({
            search: query.search,
            status: query.status,
            routeId: query.routeId,
            driverId: query.driverId,
            vehicleId: query.vehicleId,
            startedFrom,
            startedBefore,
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

    async detail(id: string): Promise<TripDto> {
        return this.trips.toTripDto(await this.trips.findLive(id));
    }

    async cancel(id: string, dto: CancelTripDto): Promise<TripDto> {
        await this.trips.findLive(id);
        return this.trips.toTripDto(
            await this.trips.close(
                id,
                'cancelled',
                `Cancelled by an administrator: ${dto.reason}`,
            ),
        );
    }
}
