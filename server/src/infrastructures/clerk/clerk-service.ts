import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClerkClient, createClerkClient, verifyToken } from '@clerk/backend';
import { ClerkAuth } from '../../shared/types/authenticated-request';

export interface ClerkUserContact {
    email: string | null;
    phone: string | null;
}

@Injectable()
export class ClerkService {
    private readonly secretKey: string;
    private readonly client: ClerkClient;

    constructor(config: ConfigService) {
        this.secretKey = config.getOrThrow<string>('CLERK_SECRET_KEY');
        this.client = createClerkClient({ secretKey: this.secretKey });
    }

    async verifySessionToken(token: string): Promise<ClerkAuth> {
        try {
            const payload = await verifyToken(token, {
                secretKey: this.secretKey,
            });
            return { clerkUserId: payload.sub, sessionId: payload.sid };
        } catch {
            throw new UnauthorizedException(
                'Your session has expired, please sign in again',
            );
        }
    }

    async revokeSession(sessionId: string): Promise<void> {
        await this.client.sessions.revokeSession(sessionId);
    }

    async revokeAllSessions(clerkUserId: string): Promise<void> {
        const sessions = await this.client.sessions.getSessionList({
            userId: clerkUserId,
            status: 'active',
        });
        await Promise.all(
            sessions.data.map((session) =>
                this.client.sessions.revokeSession(session.id),
            ),
        );
    }

    async getUserContact(clerkUserId: string): Promise<ClerkUserContact> {
        const user = await this.client.users.getUser(clerkUserId);
        return {
            email: user.primaryEmailAddress?.emailAddress ?? null,
            phone: user.primaryPhoneNumber?.phoneNumber ?? null,
        };
    }
}
