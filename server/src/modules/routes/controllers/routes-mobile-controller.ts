import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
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
import { RoutesMobileService } from '../services/routes-mobile-service';

@Controller('routes')
export class RoutesMobileController {
    constructor(private readonly service: RoutesMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@Query() query: ListActiveRoutesQueryDto): Promise<RouteSummaryDto[]> {
        return this.service.listActive(query);
    }

    @Get('network')
    @HttpResponse(HTTP_RESPONSE.OK)
    network(): Promise<NetworkLineDto[]> {
        return this.service.network();
    }

    @Get('stops/nearby')
    @HttpResponse(HTTP_RESPONSE.OK)
    nearbyStops(@Query() query: NearbyStopsQueryDto): Promise<NearbyStopDto[]> {
        return this.service.nearbyStops(query);
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', ParseUUIDPipe) id: string): Promise<RouteDetailDto> {
        return this.service.detail(id);
    }
}
