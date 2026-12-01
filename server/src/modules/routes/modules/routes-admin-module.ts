import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { RoutesAdminController } from '../controllers/routes-admin-controller';
import { RoutesRepository } from '../repositories/routes-repository';
import { RoutesAdminService } from '../services/routes-admin-service';
import { RoutesService } from '../services/routes-service';

@Module({
    imports: [NotificationsModule],
    controllers: [RoutesAdminController],
    providers: [RoutesAdminService, RoutesService, RoutesRepository],
})
export class RoutesAdminModule {}
