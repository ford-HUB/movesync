import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { HealthController } from './health-controller';
import { ClerkModule } from './infrastructures/clerk/clerk-module';
import { PrismaModule } from './infrastructures/prisma/prisma-module';
import { StorageModule } from './infrastructures/storage/storage-module';
import { AnalyticsModule } from './modules/analytics/modules/analytics-module';
import { ClerkWebhooksModule } from './modules/clerk-webhooks/modules/clerk-webhooks-module';
import { DriverApplicationsModule } from './modules/driver-applications/modules/driver-applications-module';
import { DriversModule } from './modules/drivers/modules/drivers-module';
import { NotificationsModule } from './modules/notifications/modules/notifications-module';
import { RoutesModule } from './modules/routes/modules/routes-module';
import { SavedPlacesModule } from './modules/saved-places/modules/saved-places-module';
import { SubscriptionsModule } from './modules/subscriptions/modules/subscriptions-module';
import { TrackingModule } from './modules/tracking/modules/tracking-module';
import { TripsModule } from './modules/trips/modules/trips-module';
import { UsersModule } from './modules/users/modules/users-module';
import { VehicleModelsModule } from './modules/vehicle-models/modules/vehicle-models-module';
import { VehiclesModule } from './modules/vehicles/modules/vehicles-module';
import { validateEnv } from './shared/config/validate-env';
import { ClerkAuthGuard } from './shared/guards/clerk-auth-guard';
import { RolesGuard } from './shared/guards/roles-guard';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
        PrismaModule,
        ClerkModule,
        StorageModule,
        UsersModule,
        NotificationsModule,
        DriverApplicationsModule,
        RoutesModule,
        VehiclesModule,
        TripsModule,
        TrackingModule,
        VehicleModelsModule,
        SubscriptionsModule,
        DriversModule,
        AnalyticsModule,
        SavedPlacesModule,
        ClerkWebhooksModule,
    ],
    controllers: [HealthController],
    providers: [
        { provide: APP_GUARD, useClass: ClerkAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
    ],
})
export class AppModule {}
