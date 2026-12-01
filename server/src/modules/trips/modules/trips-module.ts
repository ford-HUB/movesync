import { Module } from '@nestjs/common';
import { TripsAdminModule } from './trips-admin-module';
import { TripsCoreModule } from './trips-core-module';
import { TripsMobileModule } from './trips-mobile-module';

@Module({
    imports: [TripsCoreModule, TripsMobileModule, TripsAdminModule],
    exports: [TripsCoreModule],
})
export class TripsModule {}
