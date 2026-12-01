import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    ReviewVehicleModelDto,
    VehicleModelStateDto,
} from '../dto/vehicle-models-dto';
import { VehicleModelsService } from '../services/vehicle-models-service';

@Roles('admin')
@Controller()
export class VehicleModelsAdminController {
    constructor(private readonly service: VehicleModelsService) {}

    @Get('vehicle-models/awaiting-review')
    @HttpResponse(HTTP_RESPONSE.OK)
    awaitingReview(): Promise<{ count: number }> {
        return this.service.awaitingReview();
    }

    @Get('vehicles/:vehicleId/model')
    @HttpResponse(HTTP_RESPONSE.OK)
    forVehicle(
        @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    ): Promise<VehicleModelStateDto> {
        return this.service.forVehicle(vehicleId);
    }

    @Patch('vehicles/:vehicleId/model/:modelId')
    @HttpResponse(HTTP_RESPONSE.OK, '3D model reviewed')
    review(
        @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
        @Param('modelId', ParseUUIDPipe) modelId: string,
        @Body() dto: ReviewVehicleModelDto,
        @CurrentUser() admin: User,
    ): Promise<VehicleModelStateDto> {
        return this.service.review(vehicleId, modelId, dto, admin);
    }
}
