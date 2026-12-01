import { Controller, Get } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { MySubscriptionDto } from '../dto/subscription-response-dto';
import { SubscriptionsMobileService } from '../services/subscriptions-mobile-service';

@Roles('driver')
@Controller('drivers/me/subscription')
export class SubscriptionsMobileController {
    constructor(private readonly service: SubscriptionsMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    mine(@CurrentUser() driver: User): Promise<MySubscriptionDto> {
        return this.service.mine(driver);
    }
}
