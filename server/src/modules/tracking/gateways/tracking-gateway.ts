import { Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayInit,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
    WsException,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { ClerkService } from '../../../infrastructures/clerk/clerk-service';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { corsOrigins } from '../../../shared/utils/configure-app';
import { flattenValidationErrors } from '../../../shared/utils/flatten-validation-errors';
import { UsersService } from '../../users/services/users-service';
import {
    LocationAckDto,
    LocationUpdateDto,
    SubscribeDto,
} from '../dto/tracking-dto';
import { LocationIngestionService } from '../services/location-ingestion-service';
import {
    TrackingPublisher,
    trackingRooms,
} from '../services/tracking-publisher';

interface TrackingSocketData {
    user?: User;
}

type TrackingSocket = Socket<
    Record<string, never>,
    Record<string, never>,
    Record<string, never>,
    TrackingSocketData
>;

@WebSocketGateway({ namespace: '/tracking', cors: { origin: corsOrigins() } })
@UsePipes(
    new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        exceptionFactory: (errors) =>
            new WsException({
                message: 'Validation failed',
                errors: flattenValidationErrors(errors),
            }),
    }),
)
export class TrackingGateway implements OnGatewayInit, OnGatewayConnection {
    private readonly logger = new Logger(TrackingGateway.name);

    @WebSocketServer()
    server!: Namespace;

    constructor(
        private readonly clerk: ClerkService,
        private readonly users: UsersService,
        private readonly publisher: TrackingPublisher,
        private readonly ingestion: LocationIngestionService,
    ) {}

    afterInit(server: Namespace): void {
        this.publisher.bind(server);
    }

    async handleConnection(client: TrackingSocket): Promise<void> {
        try {
            const token = (client.handshake.auth as { token?: unknown }).token;
            if (typeof token !== 'string' || !token) {
                throw new Error('Missing token');
            }
            const auth = await this.clerk.verifySessionToken(token);
            const user = await this.users.findByClerkUserId(auth.clerkUserId);
            if (!user || user.status !== 'active') {
                throw new Error('Unknown or suspended user');
            }
            client.data.user = user;
            await client.join(trackingRooms.user(user.id));
            if (user.role === 'admin') await client.join(trackingRooms.fleet);
        } catch (error) {
            this.logger.debug(
                `Rejected tracking socket: ${(error as Error).message}`,
            );
            client.disconnect(true);
        }
    }

    @SubscribeMessage('fleet:subscribe')
    async subscribeFleet(@ConnectedSocket() client: TrackingSocket) {
        this.requireUser(client);
        await client.join(trackingRooms.fleet);
        return { ok: true };
    }

    @SubscribeMessage('fleet:unsubscribe')
    async unsubscribeFleet(@ConnectedSocket() client: TrackingSocket) {
        await client.leave(trackingRooms.fleet);
        return { ok: true };
    }

    @SubscribeMessage('tracking:subscribe')
    async subscribe(
        @ConnectedSocket() client: TrackingSocket,
        @MessageBody() dto: SubscribeDto,
    ) {
        this.requireUser(client);
        await client.join(this.roomsOf(dto));
        return { ok: true };
    }

    @SubscribeMessage('tracking:unsubscribe')
    async unsubscribe(
        @ConnectedSocket() client: TrackingSocket,
        @MessageBody() dto: SubscribeDto,
    ) {
        for (const room of this.roomsOf(dto)) await client.leave(room);
        return { ok: true };
    }

    @SubscribeMessage('location:update')
    async locationUpdate(
        @ConnectedSocket() client: TrackingSocket,
        @MessageBody() dto: LocationUpdateDto,
    ): Promise<LocationAckDto> {
        const user = this.requireUser(client);
        if (user.role !== 'driver') {
            throw new WsException('Only drivers can share their location');
        }
        const { tripId, ...point } = dto;
        try {
            return await this.ingestion.ingest(user, tripId, [point], 'live');
        } catch (error) {
            throw new WsException((error as Error).message);
        }
    }

    private requireUser(client: TrackingSocket): User {
        const user = client.data.user;
        if (!user) throw new WsException('Please sign in to continue');
        return user;
    }

    private roomsOf(dto: SubscribeDto): string[] {
        const rooms: string[] = [];
        if (dto.routeId) rooms.push(trackingRooms.route(dto.routeId));
        if (dto.tripId) rooms.push(trackingRooms.trip(dto.tripId));
        if (dto.vehicleId) rooms.push(trackingRooms.vehicle(dto.vehicleId));
        return rooms;
    }
}
