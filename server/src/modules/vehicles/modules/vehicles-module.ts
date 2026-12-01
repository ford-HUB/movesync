import { Module } from '@nestjs/common';
import { VehiclesRepository } from '../repositories/vehicles-repository';
import { VehiclesService } from '../services/vehicles-service';
import { VehiclesAdminModule } from './vehicles-admin-module';
import { VehiclesMobileModule } from './vehicles-mobile-module';

@Module({
    imports: [VehiclesMobileModule, VehiclesAdminModule],
    providers: [VehiclesService, VehiclesRepository],
    exports: [VehiclesService],
})
export class VehiclesModule {}
