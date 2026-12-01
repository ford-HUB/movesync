import { Module } from '@nestjs/common';
import { SubscriptionsModule } from '../../subscriptions/modules/subscriptions-module';
import { TripsModule } from '../../trips/modules/trips-module';
import { UsersModule } from '../../users/modules/users-module';
import { DriversAdminController } from '../controllers/drivers-admin-controller';
import { DriversAdminService } from '../services/drivers-admin-service';

@Module({
    imports: [UsersModule, TripsModule, SubscriptionsModule],
    controllers: [DriversAdminController],
    providers: [DriversAdminService],
})
export class DriversModule {}
