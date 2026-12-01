import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { RouteDetailDto, RouteSummaryDto } from '../dto/route-response-dto';
import {
    CreateRouteDto,
    ListRoutesQueryDto,
    SetRoutePathDto,
    SetRouteStopsDto,
    UpdateRouteDto,
} from '../dto/routes-admin-dto';
import { RoutesAdminService } from '../services/routes-admin-service';

@Roles('admin')
@Controller('admin/routes')
export class RoutesAdminController {
    constructor(private readonly service: RoutesAdminService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@Query() query: ListRoutesQueryDto): Promise<RouteSummaryDto[]> {
        return this.service.list(query);
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', ParseUUIDPipe) id: string): Promise<RouteDetailDto> {
        return this.service.detail(id);
    }

    @Post()
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Route created')
    create(@Body() dto: CreateRouteDto): Promise<RouteDetailDto> {
        return this.service.create(dto);
    }

    @Patch(':id')
    @HttpResponse(HTTP_RESPONSE.OK, 'Route updated')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateRouteDto,
    ): Promise<RouteDetailDto> {
        return this.service.update(id, dto);
    }

    @Put(':id/stops')
    @HttpResponse(HTTP_RESPONSE.OK, 'Stops saved')
    setStops(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SetRouteStopsDto,
    ): Promise<RouteDetailDto> {
        return this.service.setStops(id, dto);
    }

    @Put(':id/path')
    @HttpResponse(HTTP_RESPONSE.OK, 'Route path saved')
    setPath(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SetRoutePathDto,
    ): Promise<RouteDetailDto> {
        return this.service.setPath(id, dto);
    }
}
