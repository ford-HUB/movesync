import { Injectable, Logger } from '@nestjs/common';
import { UsersService } from '../../users/services/users-service';
import {
    NewNotification,
    NotificationsRepository,
} from '../repositories/notifications-repository';

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        private readonly notifications: NotificationsRepository,
        private readonly users: UsersService,
    ) {}

    async notifyAdmins(notification: NewNotification): Promise<void> {
        try {
            const adminIds = await this.users.findActiveAdminIds();
            await this.notifications.createForRecipients(
                adminIds,
                notification,
            );
        } catch (error) {
            this.logger.error(
                `Could not create the "${notification.type}" admin notification: ${(error as Error).message}`,
            );
        }
    }

    async notifyCommuters(notification: NewNotification): Promise<void> {
        try {
            await this.notifications.createForRecipients(
                await this.users.findActiveCommuterIds(),
                notification,
            );
        } catch (error) {
            this.logger.error(
                `Could not create the "${notification.type}" commuter notification: ${(error as Error).message}`,
            );
        }
    }

    async notifyUsers(
        recipientIds: string[],
        notification: NewNotification,
    ): Promise<void> {
        try {
            await this.notifications.createForRecipients(
                recipientIds,
                notification,
            );
        } catch (error) {
            this.logger.error(
                `Could not create the "${notification.type}" notification: ${(error as Error).message}`,
            );
        }
    }
}
