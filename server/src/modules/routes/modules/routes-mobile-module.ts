import { Module } from '@nestjs/common';
import { RoutesMobileController } from '../controllers/routes-mobile-controller';
import { RoutesRepository } from '../repositories/routes-repository';
import { RoutesMobileService } from '../services/routes-mobile-service';
import { RoutesService } from '../services/routes-service';

@Module({
    controllers: [RoutesMobileController],
    providers: [RoutesMobileService, RoutesService, RoutesRepository],
})
export class RoutesMobileModule {}
