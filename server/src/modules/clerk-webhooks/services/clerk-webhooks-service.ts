import {
    BadRequestException,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyWebhook } from '@clerk/backend/webhooks';
import type { WebhookEvent } from '@clerk/backend/webhooks';
import { TripsService } from '../../trips/services/trips-service';
import { UsersService } from '../../users/services/users-service';

export interface RawWebhookRequest {
    url: string;
    headers: Record<string, string | string[] | undefined>;
    rawBody: Buffer | undefined;
}

@Injectable()
export class ClerkWebhooksService {
    private readonly logger = new Logger(ClerkWebhooksService.name);

    constructor(
        private readonly config: ConfigService,
        private readonly users: UsersService,
        private readonly trips: TripsService,
    ) {}

    async handle(raw: RawWebhookRequest): Promise<{ received: true }> {
        const signingSecret = this.config.get<string>(
            'CLERK_WEBHOOK_SIGNING_SECRET',
        );
        if (!signingSecret) {
            throw new ServiceUnavailableException(
                'The Clerk webhook is not configured',
            );
        }
        if (!raw.rawBody) throw new BadRequestException('Missing body');

        const headers = new Headers();
        for (const [key, value] of Object.entries(raw.headers)) {
            if (typeof value === 'string') headers.set(key, value);
        }
        let event: WebhookEvent;
        try {
            event = await verifyWebhook(
                new Request(raw.url, {
                    method: 'POST',
                    headers,
                    body: raw.rawBody.toString('utf8'),
                }),
                { signingSecret },
            );
        } catch {
            throw new BadRequestException('Invalid webhook signature');
        }

        switch (event.type) {
            case 'user.updated':
                await this.syncContact(event.data);
                break;
            case 'user.deleted':
                if (event.data.id) await this.deactivate(event.data.id);
                break;
            default:
                break;
        }
        return { received: true };
    }

    private async syncContact(data: {
        id: string;
        primary_email_address_id: string | null;
        primary_phone_number_id: string | null;
        email_addresses: { id: string; email_address: string }[];
        phone_numbers: { id: string; phone_number: string }[];
    }): Promise<void> {
        const user = await this.users.findByClerkUserId(data.id);
        if (!user) return;
        const email =
            data.email_addresses.find(
                (item) => item.id === data.primary_email_address_id,
            )?.email_address ?? null;
        const phone =
            data.phone_numbers.find(
                (item) => item.id === data.primary_phone_number_id,
            )?.phone_number ?? null;
        const changes = {
            email: email && email !== user.email ? email : undefined,
            phone: phone && phone !== user.phone ? phone : undefined,
        };
        if (!changes.email && !changes.phone) return;
        try {
            await this.users.updateContact(user.id, changes);
        } catch (error) {
            this.logger.warn(
                `Could not sync contact details for user ${user.id}: ${(error as Error).message}`,
            );
        }
    }

    private async deactivate(clerkUserId: string): Promise<void> {
        const user = await this.users.findByClerkUserId(clerkUserId);
        if (!user) return;
        if (user.role === 'driver') {
            const active = await this.trips.findActiveByDriver(user.id);
            if (active) {
                await this.trips.close(
                    active.id,
                    'cancelled',
                    'Driver account was deleted',
                );
            }
        }
        await this.users.setStatus(user.id, 'suspended');
        this.logger.log(`Deactivated user ${user.id} after Clerk deletion`);
    }
}
