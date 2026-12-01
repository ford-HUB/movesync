import { Module } from '@nestjs/common';
import { RoutesModule } from '../../routes/modules/routes-module';
import { FaresController } from '../controllers/fares-controller';
import { VehiclesMobileController } from '../controllers/vehicles-mobile-controller';
import { VehiclesRepository } from '../repositories/vehicles-repository';
import { VehiclesMobileService } from '../services/vehicles-mobile-service';

@Module({
    imports: [RoutesModule],
    controllers: [VehiclesMobileController, FaresController],
    providers: [VehiclesMobileService, VehiclesRepository],
})
export class VehiclesMobileModule {}
