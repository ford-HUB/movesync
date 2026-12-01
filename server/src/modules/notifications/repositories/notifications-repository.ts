import { Injectable } from '@nestjs/common';
import type {
    Notification,
    NotificationType,
    Prisma,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface NewNotification {
    type: NotificationType;
    title: string;
    body: string;
    applicationId?: string;
    metadata?: Prisma.InputJsonValue;
}

@Injectable()
export class NotificationsRepository {
    constructor(private readonly prisma: PrismaService) {}

    async createForRecipients(
        recipientIds: string[],
        notification: NewNotification,
    ): Promise<void> {
        if (recipientIds.length === 0) return;
        await this.prisma.notification.createMany({
            data: recipientIds.map((recipientId) => ({
                ...notification,
                recipientId,
            })),
        });
    }

    async findForRecipient(
        recipientId: string,
        take: number,
    ): Promise<{ items: Notification[]; unreadCount: number }> {
        const [items, unreadCount] = await this.prisma.$transaction([
            this.prisma.notification.findMany({
                where: { recipientId },
                orderBy: { createdAt: 'desc' },
                take,
            }),
            this.prisma.notification.count({
                where: { recipientId, readAt: null },
            }),
        ]);
        return { items, unreadCount };
    }

    async markRead(recipientId: string, id: string): Promise<boolean> {
        const found = await this.prisma.notification.findFirst({
            where: { id, recipientId },
            select: { id: true },
        });
        if (!found) return false;
        await this.prisma.notification.updateMany({
            where: { id, readAt: null },
            data: { readAt: new Date() },
        });
        return true;
    }

    async markAllRead(recipientId: string): Promise<void> {
        await this.prisma.notification.updateMany({
            where: { recipientId, readAt: null },
            data: { readAt: new Date() },
        });
    }
}
