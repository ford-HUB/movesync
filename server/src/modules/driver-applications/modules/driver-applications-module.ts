import { Module } from '@nestjs/common';
import { DriverApplicationsAdminModule } from './driver-applications-admin-module';
import { DriverApplicationsMobileModule } from './driver-applications-mobile-module';

@Module({
    imports: [DriverApplicationsMobileModule, DriverApplicationsAdminModule],
})
export class DriverApplicationsModule {}
