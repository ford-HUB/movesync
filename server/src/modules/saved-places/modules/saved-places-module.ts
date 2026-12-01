import { Module } from '@nestjs/common';
import { SavedPlacesMobileController } from '../controllers/saved-places-mobile-controller';
import { SavedPlacesRepository } from '../repositories/saved-places-repository';
import { SavedPlacesMobileService } from '../services/saved-places-mobile-service';

@Module({
    controllers: [SavedPlacesMobileController],
    providers: [SavedPlacesMobileService, SavedPlacesRepository],
})
export class SavedPlacesModule {}
