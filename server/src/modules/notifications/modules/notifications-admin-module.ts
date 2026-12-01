import { Module } from '@nestjs/common';
import { NotificationsAdminController } from '../controllers/notifications-admin-controller';
import { NotificationsRepository } from '../repositories/notifications-repository';
import { NotificationsAdminService } from '../services/notifications-admin-service';

@Module({
    controllers: [NotificationsAdminController],
    providers: [NotificationsAdminService, NotificationsRepository],
})
export class NotificationsAdminModule {}
