import { Module } from '@nestjs/common';
import { TripsModule } from '../../trips/modules/trips-module';
import { UsersModule } from '../../users/modules/users-module';
import { ClerkWebhooksController } from '../controllers/clerk-webhooks-controller';
import { ClerkWebhooksService } from '../services/clerk-webhooks-service';

@Module({
    imports: [UsersModule, TripsModule],
    controllers: [ClerkWebhooksController],
    providers: [ClerkWebhooksService],
})
export class ClerkWebhooksModule {}
