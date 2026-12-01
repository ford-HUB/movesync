import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Put,
    Query,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    PaginatedVehiclesDto,
    VehicleDetailDto,
    VehicleTypeSettingDto,
} from '../dto/vehicle-response-dto';
import {
    AssignRouteDto,
    ListVehiclesQueryDto,
    UpdateVehicleDto,
    UpdateVehicleTypeSettingDto,
    VehicleTypeParamDto,
    VerifyCapacityDto,
} from '../dto/vehicles-admin-dto';
import { VehiclesAdminService } from '../services/vehicles-admin-service';

@Roles('admin')
@Controller()
export class VehiclesAdminController {
    constructor(private readonly service: VehiclesAdminService) {}

    @Get('vehicles')
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@Query() query: ListVehiclesQueryDto): Promise<PaginatedVehiclesDto> {
        return this.service.list(query);
    }

    @Get('vehicles/:id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', ParseUUIDPipe) id: string): Promise<VehicleDetailDto> {
        return this.service.detail(id);
    }

    @Patch('vehicles/:id')
    @HttpResponse(HTTP_RESPONSE.OK, 'Vehicle updated')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateVehicleDto,
    ): Promise<VehicleDetailDto> {
        return this.service.update(id, dto);
    }

    @Put('vehicles/:id/capacity')
    @HttpResponse(HTTP_RESPONSE.OK, 'Capacity verified')
    verifyCapacity(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: VerifyCapacityDto,
    ): Promise<VehicleDetailDto> {
        return this.service.verifyCapacity(id, dto);
    }

    @Put('vehicles/:id/route')
    @HttpResponse(HTTP_RESPONSE.OK, 'Route assignment saved')
    assignRoute(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: AssignRouteDto,
        @CurrentUser() admin: User,
    ): Promise<VehicleDetailDto> {
        return this.service.assignRoute(id, dto, admin);
    }

    @Get('vehicle-types')
    @HttpResponse(HTTP_RESPONSE.OK)
    typeSettings(): Promise<VehicleTypeSettingDto[]> {
        return this.service.typeSettings();
    }

    @Put('vehicle-types/:type')
    @HttpResponse(HTTP_RESPONSE.OK, 'Vehicle type updated')
    updateTypeSetting(
        @Param() params: VehicleTypeParamDto,
        @Body() dto: UpdateVehicleTypeSettingDto,
    ): Promise<VehicleTypeSettingDto> {
        return this.service.updateTypeSetting(params.type, dto);
    }
}
