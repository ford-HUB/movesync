import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { UsersModule } from '../../users/modules/users-module';
import { DriverApplicationsMobileController } from '../controllers/driver-applications-mobile-controller';
import { DriverApplicationsRepository } from '../repositories/driver-applications-repository';
import { ApplicationPresenterService } from '../services/application-presenter-service';
import { ApplicationRulesService } from '../services/application-rules-service';
import { DocumentUploadService } from '../services/document-upload-service';
import { DriverApplicationsMobileService } from '../services/driver-applications-mobile-service';

@Module({
    imports: [UsersModule, NotificationsModule],
    controllers: [DriverApplicationsMobileController],
    providers: [
        DriverApplicationsMobileService,
        DriverApplicationsRepository,
        ApplicationRulesService,
        ApplicationPresenterService,
        DocumentUploadService,
    ],
})
export class DriverApplicationsMobileModule {}
