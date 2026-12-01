import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { SubscriptionsRepository } from '../repositories/subscriptions-repository';
import { DAY_MS, EXPIRING_SOON_DAYS } from './subscriptions-service';

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

@Injectable()
export class SubscriptionExpiryService
    implements OnModuleInit, OnModuleDestroy
{
    private readonly logger = new Logger(SubscriptionExpiryService.name);
    private timer: NodeJS.Timeout | null = null;

    constructor(
        private readonly subscriptions: SubscriptionsRepository,
        private readonly notifications: NotificationsService,
    ) {}

    onModuleInit(): void {
        if (process.env.NODE_ENV === 'test') return;
        this.timer = setInterval(() => void this.warn(), CHECK_INTERVAL_MS);
        setTimeout(() => void this.warn(), 30_000);
    }

    onModuleDestroy(): void {
        if (this.timer) clearInterval(this.timer);
    }

    async warn(now = new Date()): Promise<void> {
        try {
            const due = await this.subscriptions.dueForExpiryWarning(
                now,
                new Date(now.getTime() + EXPIRING_SOON_DAYS * DAY_MS),
            );
            for (const subscription of due) {
                const days = Math.ceil(
                    (subscription.endsAt.getTime() - now.getTime()) / DAY_MS,
                );
                await this.notifications.notifyUsers([subscription.driverId], {
                    type: 'subscription_expiring',
                    title: 'Subscription expiring soon',
                    body: `Your ${subscription.plan.name} plan ends in ${days} day${days === 1 ? '' : 's'}. Contact the administrator to renew it so you can keep starting trips.`,
                    metadata: { subscriptionId: subscription.id },
                });
                await this.subscriptions.markWarned(subscription.id, now);
            }
        } catch (error) {
            this.logger.error(
                `Subscription expiry check failed: ${(error as Error).message}`,
            );
        }
    }
}
