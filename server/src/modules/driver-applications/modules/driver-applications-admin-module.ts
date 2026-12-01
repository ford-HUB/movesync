import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { VehiclesModule } from '../../vehicles/modules/vehicles-module';
import { DriverApplicationsAdminController } from '../controllers/driver-applications-admin-controller';
import { DriverApplicationsRepository } from '../repositories/driver-applications-repository';
import { ApplicationPresenterService } from '../services/application-presenter-service';
import { ApplicationRulesService } from '../services/application-rules-service';
import { DriverApplicationsAdminService } from '../services/driver-applications-admin-service';

@Module({
    imports: [VehiclesModule, NotificationsModule],
    controllers: [DriverApplicationsAdminController],
    providers: [
        DriverApplicationsAdminService,
        DriverApplicationsRepository,
        ApplicationRulesService,
        ApplicationPresenterService,
    ],
})
export class DriverApplicationsAdminModule {}
