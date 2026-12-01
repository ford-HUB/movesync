import { Injectable } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { MySubscriptionDto } from '../dto/subscription-response-dto';
import { SubscriptionsService } from './subscriptions-service';

@Injectable()
export class SubscriptionsMobileService {
    constructor(private readonly domain: SubscriptionsService) {}

    async mine(driver: User): Promise<MySubscriptionDto> {
        const now = new Date();
        return toDto(MySubscriptionDto, {
            subscription: await this.domain.currentFor(driver.id, now),
            canStartTrips: await this.domain.hasActive(driver.id, now),
        });
    }
}
