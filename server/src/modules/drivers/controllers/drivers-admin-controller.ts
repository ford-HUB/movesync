import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Query,
} from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    DriverDetailDto,
    ListDriversQueryDto,
    PaginatedDriversDto,
    UpdateDriverStatusDto,
} from '../dto/drivers-admin-dto';
import { DriversAdminService } from '../services/drivers-admin-service';

@Roles('admin')
@Controller('drivers')
export class DriversAdminController {
    constructor(private readonly service: DriversAdminService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@Query() query: ListDriversQueryDto): Promise<PaginatedDriversDto> {
        return this.service.list(query);
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', ParseUUIDPipe) id: string): Promise<DriverDetailDto> {
        return this.service.detail(id);
    }

    @Patch(':id/status')
    @HttpResponse(HTTP_RESPONSE.OK, 'Driver status updated')
    updateStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateDriverStatusDto,
    ): Promise<DriverDetailDto> {
        return this.service.updateStatus(id, dto);
    }
}
