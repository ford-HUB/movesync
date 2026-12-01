import {
    ExecutionContext,
    ForbiddenException,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { User } from '../../infrastructures/prisma/generated/client';
import { UsersService } from '../../modules/users/services/users-service';
import { AuthenticatedRequest } from '../types/authenticated-request';
import { RolesGuard } from './roles-guard';

const admin: User = {
    id: '6f1c2c1e-0000-4000-8000-0000000000aa',
    clerkUserId: 'user_admin',
    role: 'admin',
    status: 'active',
    fullName: 'MoveSync Administrator',
    email: 'admin@example.com',
    phone: null,
    birthDate: null,
    gender: null,
    avatarKey: null,
    avatarPresetId: null,
    rideAlerts: true,
    createdAt: new Date('2026-11-21T00:00:00.000Z'),
    updatedAt: new Date('2026-11-21T00:00:00.000Z'),
};

describe('RolesGuard', () => {
    let roles: string[] | undefined;
    let findByClerkUserId: jest.Mock;
    let guard: RolesGuard;

    const contextFor = (request: Partial<AuthenticatedRequest>) =>
        ({
            getHandler: () => undefined,
            getClass: () => undefined,
            switchToHttp: () => ({ getRequest: () => request }),
        }) as unknown as ExecutionContext;

    beforeEach(() => {
        roles = ['admin'];
        findByClerkUserId = jest.fn();
        guard = new RolesGuard(
            {
                getAllAndOverride: () => roles,
            } as unknown as Reflector,
            { findByClerkUserId } as unknown as UsersService,
        );
    });

    it('skips the lookup for routes without roles', async () => {
        roles = undefined;
        await expect(guard.canActivate(contextFor({}))).resolves.toBe(true);
        expect(findByClerkUserId).not.toHaveBeenCalled();
    });

    it('attaches the local admin user', async () => {
        findByClerkUserId.mockResolvedValue(admin);
        const request: Partial<AuthenticatedRequest> = {
            auth: { clerkUserId: 'user_admin', sessionId: 'sess_1' },
        };
        await expect(guard.canActivate(contextFor(request))).resolves.toBe(
            true,
        );
        expect(request.user).toBe(admin);
    });

    it('rejects a signed-in user with another role', async () => {
        findByClerkUserId.mockResolvedValue({ ...admin, role: 'commuter' });
        await expect(
            guard.canActivate(
                contextFor({
                    auth: { clerkUserId: 'user_admin', sessionId: 'sess_1' },
                }),
            ),
        ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects a Clerk user with no local account', async () => {
        findByClerkUserId.mockResolvedValue(null);
        await expect(
            guard.canActivate(
                contextFor({
                    auth: { clerkUserId: 'user_x', sessionId: 'sess_1' },
                }),
            ),
        ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects a suspended administrator', async () => {
        findByClerkUserId.mockResolvedValue({ ...admin, status: 'suspended' });
        await expect(
            guard.canActivate(
                contextFor({
                    auth: { clerkUserId: 'user_admin', sessionId: 'sess_1' },
                }),
            ),
        ).rejects.toThrow('This account has been suspended');
    });

    it('requires authentication', async () => {
        await expect(guard.canActivate(contextFor({}))).rejects.toBeInstanceOf(
            UnauthorizedException,
        );
    });
});
