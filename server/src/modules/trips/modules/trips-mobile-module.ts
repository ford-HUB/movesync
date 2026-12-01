import { Module } from '@nestjs/common';
import { TripsMobileController } from '../controllers/trips-mobile-controller';
import { TripsMobileService } from '../services/trips-mobile-service';
import { TripsCoreModule } from './trips-core-module';

@Module({
    imports: [TripsCoreModule],
    controllers: [TripsMobileController],
    providers: [TripsMobileService],
})
export class TripsMobileModule {}
