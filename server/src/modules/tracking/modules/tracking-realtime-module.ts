import { Module } from '@nestjs/common';
import { TrackingPublisher } from '../services/tracking-publisher';

@Module({
    providers: [TrackingPublisher],
    exports: [TrackingPublisher],
})
export class TrackingRealtimeModule {}
