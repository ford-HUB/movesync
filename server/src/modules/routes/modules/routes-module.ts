import { Module } from '@nestjs/common';
import { RoutesRepository } from '../repositories/routes-repository';
import { RoutesService } from '../services/routes-service';
import { RoutesAdminModule } from './routes-admin-module';
import { RoutesMobileModule } from './routes-mobile-module';

@Module({
    imports: [RoutesMobileModule, RoutesAdminModule],
    providers: [RoutesService, RoutesRepository],
    exports: [RoutesService],
})
export class RoutesModule {}
