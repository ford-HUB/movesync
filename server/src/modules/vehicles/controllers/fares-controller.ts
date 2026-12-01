import { Controller, Get } from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { FareTableDto } from '../dto/vehicle-response-dto';
import { VehiclesMobileService } from '../services/vehicles-mobile-service';

@Roles('commuter', 'driver', 'admin')
@Controller('fares')
export class FaresController {
    constructor(private readonly service: VehiclesMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    fares(): Promise<FareTableDto> {
        return this.service.fares();
    }
}
