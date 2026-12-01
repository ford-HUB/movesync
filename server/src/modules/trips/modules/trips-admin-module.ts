import { Module } from '@nestjs/common';
import { TripsAdminController } from '../controllers/trips-admin-controller';
import { TripsAdminService } from '../services/trips-admin-service';
import { TripsCoreModule } from './trips-core-module';

@Module({
    imports: [TripsCoreModule],
    controllers: [TripsAdminController],
    providers: [TripsAdminService],
})
export class TripsAdminModule {}
