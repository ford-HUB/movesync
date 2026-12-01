import { Request } from 'express';
import type { User } from '../../infrastructures/prisma/generated/client';

export interface ClerkAuth {
    clerkUserId: string;
    sessionId: string | undefined;
}

export interface AuthenticatedRequest extends Request {
    auth?: ClerkAuth;
    user?: User;
}
