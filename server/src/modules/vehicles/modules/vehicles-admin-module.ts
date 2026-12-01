import { Module } from '@nestjs/common';
import { RoutesModule } from '../../routes/modules/routes-module';
import { VehiclesAdminController } from '../controllers/vehicles-admin-controller';
import { VehiclesRepository } from '../repositories/vehicles-repository';
import { VehiclesAdminService } from '../services/vehicles-admin-service';

@Module({
    imports: [RoutesModule],
    controllers: [VehiclesAdminController],
    providers: [VehiclesAdminService, VehiclesRepository],
})
export class VehiclesAdminModule {}
