import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { SubscriptionsAdminController } from '../controllers/subscriptions-admin-controller';
import { SubscriptionsMobileController } from '../controllers/subscriptions-mobile-controller';
import { SubscriptionsRepository } from '../repositories/subscriptions-repository';
import { SubscriptionExpiryService } from '../services/subscription-expiry-service';
import { SubscriptionsAdminService } from '../services/subscriptions-admin-service';
import { SubscriptionsMobileService } from '../services/subscriptions-mobile-service';
import { SubscriptionsService } from '../services/subscriptions-service';

@Module({
    imports: [NotificationsModule],
    controllers: [SubscriptionsAdminController, SubscriptionsMobileController],
    providers: [
        SubscriptionsRepository,
        SubscriptionsService,
        SubscriptionsAdminService,
        SubscriptionsMobileService,
        SubscriptionExpiryService,
    ],
    exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
