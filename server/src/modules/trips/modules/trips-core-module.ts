import { Module } from '@nestjs/common';
import { RoutesModule } from '../../routes/modules/routes-module';
import { SubscriptionsModule } from '../../subscriptions/modules/subscriptions-module';
import { TrackingRealtimeModule } from '../../tracking/modules/tracking-realtime-module';
import { VehiclesModule } from '../../vehicles/modules/vehicles-module';
import { TripsRepository } from '../repositories/trips-repository';
import { EtaService } from '../services/eta-service';
import { TripsService } from '../services/trips-service';

@Module({
    imports: [
        VehiclesModule,
        RoutesModule,
        SubscriptionsModule,
        TrackingRealtimeModule,
    ],
    providers: [TripsService, TripsRepository, EtaService],
    exports: [TripsService, EtaService],
})
export class TripsCoreModule {}
