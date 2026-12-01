import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    LiveVehicleDto,
    TripLiveDetailDto,
} from '../../trips/dto/trip-response-dto';
import {
    FleetQueryDto,
    FollowRideDto,
    FollowStateDto,
    LocationAckDto,
    SearchVehiclesQueryDto,
    SubmitLocationsDto,
    VehicleLiveQueryDto,
} from '../dto/tracking-dto';
import { LocationIngestionService } from '../services/location-ingestion-service';
import { RideAlertsService } from '../services/ride-alerts-service';
import { TrackingLiveService } from '../services/tracking-live-service';

const pointOf = (query: VehicleLiveQueryDto) =>
    query.lat !== undefined && query.lng !== undefined
        ? { lat: query.lat, lng: query.lng }
        : undefined;

@Roles('commuter', 'driver', 'admin')
@Controller('tracking')
export class TrackingController {
    constructor(
        private readonly live: TrackingLiveService,
        private readonly ingestion: LocationIngestionService,
        private readonly alerts: RideAlertsService,
    ) {}

    @Get('fleet')
    @HttpResponse(HTTP_RESPONSE.OK)
    fleet(@Query() query: FleetQueryDto): Promise<LiveVehicleDto[]> {
        return this.live.fleet(query.routeId);
    }

    @Get('vehicles')
    @HttpResponse(HTTP_RESPONSE.OK)
    search(@Query() query: SearchVehiclesQueryDto): Promise<LiveVehicleDto[]> {
        return this.live.search(query);
    }

    @Get('vehicles/:vehicleId')
    @HttpResponse(HTTP_RESPONSE.OK)
    vehicle(
        @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
        @Query() query: VehicleLiveQueryDto,
    ): Promise<TripLiveDetailDto> {
        return this.live.byVehicle(vehicleId, pointOf(query));
    }

    @Get('trips/:tripId')
    @HttpResponse(HTTP_RESPONSE.OK)
    trip(
        @Param('tripId', ParseUUIDPipe) tripId: string,
        @Query() query: VehicleLiveQueryDto,
    ): Promise<TripLiveDetailDto> {
        return this.live.byTrip(tripId, pointOf(query));
    }

    @Roles('commuter')
    @Get('follow')
    @HttpResponse(HTTP_RESPONSE.OK)
    follow(@CurrentUser() commuter: User): Promise<FollowStateDto> {
        return this.alerts.current(commuter);
    }

    @Roles('commuter')
    @Put('follow')
    @HttpResponse(HTTP_RESPONSE.OK, 'Set as your ride')
    setFollow(
        @CurrentUser() commuter: User,
        @Body() dto: FollowRideDto,
    ): Promise<FollowStateDto> {
        return this.alerts.follow(
            commuter,
            dto.vehicleId,
            dto.lat !== undefined && dto.lng !== undefined
                ? { lat: dto.lat, lng: dto.lng }
                : null,
        );
    }

    @Roles('commuter')
    @Delete('follow')
    @HttpResponse(HTTP_RESPONSE.OK, 'Ride cleared')
    clearFollow(@CurrentUser() commuter: User): Promise<FollowStateDto> {
        return this.alerts.unfollow(commuter);
    }

    @Roles('driver')
    @Post('locations')
    @HttpResponse(HTTP_RESPONSE.OK, 'Locations received')
    submit(
        @CurrentUser() driver: User,
        @Body() dto: SubmitLocationsDto,
    ): Promise<LocationAckDto> {
        return this.ingestion.ingest(driver, dto.tripId, dto.points, 'batch');
    }
}
