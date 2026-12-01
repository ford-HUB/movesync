import { Expose, Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import type { NotificationType } from '../../../infrastructures/prisma/generated/client';

export class ListNotificationsQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    limit: number = 20;
}

export class NotificationDto {
    @Expose() id!: string;
    @Expose() type!: NotificationType;
    @Expose() title!: string;
    @Expose() body!: string;
    @Expose() applicationId!: string | null;
    @Expose() metadata!: Record<string, unknown> | null;
    @Expose() readAt!: string | null;
    @Expose() createdAt!: string;
}

export class NotificationListDto {
    @Expose()
    @Type(() => NotificationDto)
    items!: NotificationDto[];

    @Expose() unreadCount!: number;
}
