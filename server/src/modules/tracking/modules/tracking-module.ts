import { Module } from '@nestjs/common';
import { RoutesModule } from '../../routes/modules/routes-module';
import { TripsModule } from '../../trips/modules/trips-module';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { UsersModule } from '../../users/modules/users-module';
import { TrackingController } from '../controllers/tracking-controller';
import { TrackingGateway } from '../gateways/tracking-gateway';
import { TrackingRepository } from '../repositories/tracking-repository';
import { RideFollowsRepository } from '../repositories/ride-follows-repository';
import { GpsValidationService } from '../services/gps-validation-service';
import { RideAlertsService } from '../services/ride-alerts-service';
import { LocationIngestionService } from '../services/location-ingestion-service';
import { TrackingLiveService } from '../services/tracking-live-service';
import { TrackingStatusService } from '../services/tracking-status-service';
import { TrackingRealtimeModule } from './tracking-realtime-module';

@Module({
    imports: [
        TrackingRealtimeModule,
        TripsModule,
        RoutesModule,
        UsersModule,
        NotificationsModule,
    ],
    controllers: [TrackingController],
    providers: [
        TrackingGateway,
        TrackingRepository,
        GpsValidationService,
        LocationIngestionService,
        TrackingLiveService,
        TrackingStatusService,
        RideFollowsRepository,
        RideAlertsService,
    ],
})
export class TrackingModule {}
