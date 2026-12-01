import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Query,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { PaginatedTripsDto, TripDto } from '../dto/trip-response-dto';
import {
    EndTripDto,
    TripHistoryQueryDto,
    UpdateOccupancyDto,
} from '../dto/trips-mobile-dto';
import { TripsMobileService } from '../services/trips-mobile-service';

@Roles('driver')
@Controller('trips')
export class TripsMobileController {
    constructor(private readonly service: TripsMobileService) {}

    @Post()
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Trip started')
    start(@CurrentUser() driver: User): Promise<TripDto> {
        return this.service.start(driver);
    }

    @Get('active')
    @HttpResponse(HTTP_RESPONSE.OK)
    active(@CurrentUser() driver: User): Promise<TripDto | null> {
        return this.service.active(driver);
    }

    @Get('mine')
    @HttpResponse(HTTP_RESPONSE.OK)
    mine(
        @CurrentUser() driver: User,
        @Query() query: TripHistoryQueryDto,
    ): Promise<PaginatedTripsDto> {
        return this.service.mine(driver, query);
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(
        @CurrentUser() driver: User,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<TripDto> {
        return this.service.detail(driver, id);
    }

    @Post(':id/end')
    @HttpResponse(HTTP_RESPONSE.OK, 'Trip ended')
    end(
        @CurrentUser() driver: User,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: EndTripDto,
    ): Promise<TripDto> {
        return this.service.end(driver, id, dto);
    }

    @Post(':id/occupancy')
    @HttpResponse(HTTP_RESPONSE.OK, 'Occupancy updated')
    updateOccupancy(
        @CurrentUser() driver: User,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateOccupancyDto,
    ): Promise<TripDto> {
        return this.service.updateOccupancy(driver, id, dto);
    }
}
