import { Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { NotificationListDto } from '../dto/notifications-admin-dto';
import { NotificationsRepository } from '../repositories/notifications-repository';

@Injectable()
export class NotificationsAdminService {
    constructor(private readonly notifications: NotificationsRepository) {}

    async list(admin: User, limit: number): Promise<NotificationListDto> {
        const { items, unreadCount } =
            await this.notifications.findForRecipient(admin.id, limit);
        return toDto(NotificationListDto, {
            unreadCount,
            items: items.map((item) => ({
                id: item.id,
                type: item.type,
                title: item.title,
                body: item.body,
                applicationId: item.applicationId,
                metadata: item.metadata ?? null,
                readAt: item.readAt?.toISOString() ?? null,
                createdAt: item.createdAt.toISOString(),
            })),
        });
    }

    async markRead(
        admin: User,
        id: string,
        limit: number,
    ): Promise<NotificationListDto> {
        if (!(await this.notifications.markRead(admin.id, id))) {
            throw new NotFoundException('Notification not found');
        }
        return this.list(admin, limit);
    }

    async markAllRead(
        admin: User,
        limit: number,
    ): Promise<NotificationListDto> {
        await this.notifications.markAllRead(admin.id);
        return this.list(admin, limit);
    }
}
