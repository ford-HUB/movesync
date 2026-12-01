import { Controller, Get } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { DriverAssignmentDto } from '../dto/vehicle-response-dto';
import { VehiclesMobileService } from '../services/vehicles-mobile-service';

@Roles('driver')
@Controller('drivers/me/assignment')
export class VehiclesMobileController {
    constructor(private readonly service: VehiclesMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    assignment(@CurrentUser() driver: User): Promise<DriverAssignmentDto> {
        return this.service.assignment(driver);
    }
}
