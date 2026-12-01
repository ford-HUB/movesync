import { Module } from '@nestjs/common';
import { UsersModule } from '../../users/modules/users-module';
import { NotificationsRepository } from '../repositories/notifications-repository';
import { NotificationsService } from '../services/notifications-service';
import { NotificationsAdminModule } from './notifications-admin-module';

@Module({
    imports: [UsersModule, NotificationsAdminModule],
    providers: [NotificationsService, NotificationsRepository],
    exports: [NotificationsService],
})
export class NotificationsModule {}
