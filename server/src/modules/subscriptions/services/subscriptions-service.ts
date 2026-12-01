import { ForbiddenException, Injectable } from '@nestjs/common';
import { toDto } from '../../../shared/utils/to-dto';
import {
    DriverSubscriptionDto,
    SubscriptionState,
} from '../dto/subscription-response-dto';
import {
    SubscriptionRecord,
    SubscriptionsRepository,
} from '../repositories/subscriptions-repository';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const EXPIRING_SOON_DAYS = 7;

export const NO_SUBSCRIPTION_MESSAGE =
    'No active subscription, contact the administrator.';

@Injectable()
export class SubscriptionsService {
    constructor(private readonly subscriptions: SubscriptionsRepository) {}

    state(record: SubscriptionRecord, now = new Date()): SubscriptionState {
        if (record.status === 'cancelled') return 'cancelled';
        if (record.endsAt <= now) return 'expired';
        if (record.startsAt > now) return 'scheduled';
        if (
            record.endsAt.getTime() - now.getTime() <=
            EXPIRING_SOON_DAYS * DAY_MS
        ) {
            return 'expiring_soon';
        }
        return 'active';
    }

    toDto(record: SubscriptionRecord, now = new Date()): DriverSubscriptionDto {
        return toDto(DriverSubscriptionDto, {
            ...record,
            state: this.state(record, now),
            daysLeft: Math.max(
                0,
                Math.ceil((record.endsAt.getTime() - now.getTime()) / DAY_MS),
            ),
        });
    }

    async currentFor(
        driverId: string,
        now = new Date(),
    ): Promise<DriverSubscriptionDto | null> {
        const record =
            (await this.subscriptions.findCurrent(driverId, now)) ??
            (await this.subscriptions.findLatest(driverId));
        return record ? this.toDto(record, now) : null;
    }

    async hasActive(driverId: string, now = new Date()): Promise<boolean> {
        return (await this.subscriptions.findCurrent(driverId, now)) !== null;
    }

    async assertCanStartTrip(driverId: string): Promise<void> {
        if (!(await this.hasActive(driverId))) {
            throw new ForbiddenException(NO_SUBSCRIPTION_MESSAGE);
        }
    }

    async countDriversWithoutSubscription(now = new Date()): Promise<number> {
        return (await this.subscriptions.driversWithoutSubscription(now))
            .length;
    }
}
