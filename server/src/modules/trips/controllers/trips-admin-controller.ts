import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Query,
} from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { PaginatedTripsDto, TripDto } from '../dto/trip-response-dto';
import { CancelTripDto, ListTripsQueryDto } from '../dto/trips-admin-dto';
import { TripsAdminService } from '../services/trips-admin-service';

@Roles('admin')
@Controller('admin/trips')
export class TripsAdminController {
    constructor(private readonly service: TripsAdminService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@Query() query: ListTripsQueryDto): Promise<PaginatedTripsDto> {
        return this.service.list(query);
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', ParseUUIDPipe) id: string): Promise<TripDto> {
        return this.service.detail(id);
    }

    @Post(':id/cancel')
    @HttpResponse(HTTP_RESPONSE.OK, 'Trip cancelled')
    cancel(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CancelTripDto,
    ): Promise<TripDto> {
        return this.service.cancel(id, dto);
    }
}
