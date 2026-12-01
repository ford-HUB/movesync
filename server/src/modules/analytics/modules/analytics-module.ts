import { Module } from '@nestjs/common';
import { RoutesModule } from '../../routes/modules/routes-module';
import { SubscriptionsModule } from '../../subscriptions/modules/subscriptions-module';
import { TripsModule } from '../../trips/modules/trips-module';
import { UsersModule } from '../../users/modules/users-module';
import { VehiclesModule } from '../../vehicles/modules/vehicles-module';
import { AnalyticsAdminController } from '../controllers/analytics-admin-controller';
import { AnalyticsRepository } from '../repositories/analytics-repository';
import { AnalyticsAdminService } from '../services/analytics-admin-service';

@Module({
    imports: [
        UsersModule,
        VehiclesModule,
        RoutesModule,
        TripsModule,
        SubscriptionsModule,
    ],
    controllers: [AnalyticsAdminController],
    providers: [AnalyticsAdminService, AnalyticsRepository],
})
export class AnalyticsModule {}
