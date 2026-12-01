import { Module } from '@nestjs/common';
import { NotificationsModule } from '../../notifications/modules/notifications-module';
import { TripsModule } from '../../trips/modules/trips-module';
import { VehicleModelsAdminController } from '../controllers/vehicle-models-admin-controller';
import { VehicleModelsMobileController } from '../controllers/vehicle-models-mobile-controller';
import { VehicleModelsRepository } from '../repositories/vehicle-models-repository';
import { VehicleModelsService } from '../services/vehicle-models-service';

@Module({
    imports: [TripsModule, NotificationsModule],
    controllers: [VehicleModelsAdminController, VehicleModelsMobileController],
    providers: [VehicleModelsService, VehicleModelsRepository],
})
export class VehicleModelsModule {}
