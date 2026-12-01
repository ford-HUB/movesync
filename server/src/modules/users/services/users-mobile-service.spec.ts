import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
} from '@nestjs/common';
import { ClerkService } from '../../../infrastructures/clerk/clerk-service';
import { User } from '../../../infrastructures/prisma/generated/client';
import { UsersRepository } from '../repositories/users-repository';
import { UserAvatarService } from './user-avatar-service';
import { UsersMobileService } from './users-mobile-service';

const avatars = {
    view: jest.fn().mockResolvedValue(null),
} as unknown as UserAvatarService;

const baseUser: User = {
    id: '6f1c2c1e-0000-4000-8000-000000000001',
    clerkUserId: 'user_123',
    role: 'commuter',
    status: 'active',
    fullName: 'Juan Dela Cruz',
    email: 'juan@example.com',
    phone: '+639123456789',
    birthDate: new Date('2000-05-17T00:00:00.000Z'),
    gender: 'male',
    avatarKey: null,
    avatarPresetId: null,
    rideAlerts: true,
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
    updatedAt: new Date('2026-11-20T00:00:00.000Z'),
};

describe('UsersMobileService.verifySsoSignIn', () => {
    const auth = { clerkUserId: 'user_123', sessionId: 'sess_123' };
    let findByClerkUserId: jest.Mock;
    let revokeSession: jest.Mock;
    let service: UsersMobileService;

    beforeEach(() => {
        findByClerkUserId = jest.fn();
        revokeSession = jest.fn().mockResolvedValue(undefined);
        service = new UsersMobileService(
            { findByClerkUserId } as unknown as UsersRepository,
            { revokeSession } as unknown as ClerkService,
            avatars,
        );
    });

    it('returns the commuter profile for a registered commuter', async () => {
        findByClerkUserId.mockResolvedValue(baseUser);

        const result = await service.verifySsoSignIn(auth);

        expect(result.registered).toBe(true);
        expect(result.user?.role).toBe('commuter');
        expect(result.user?.birthDate).toBe('2000-05-17');
        expect(result.user).not.toHaveProperty('clerkUserId');
        expect(revokeSession).not.toHaveBeenCalled();
    });

    it('reports unregistered when no local user exists yet', async () => {
        findByClerkUserId.mockResolvedValue(null);

        const result = await service.verifySsoSignIn(auth);

        expect(result).toEqual(
            expect.objectContaining({ registered: false, user: null }),
        );
        expect(revokeSession).not.toHaveBeenCalled();
    });

    it.each(['driver', 'admin'] as const)(
        'revokes the session and rejects a %s',
        async (role) => {
            findByClerkUserId.mockResolvedValue({ ...baseUser, role });

            await expect(service.verifySsoSignIn(auth)).rejects.toBeInstanceOf(
                ForbiddenException,
            );
            expect(revokeSession).toHaveBeenCalledWith('sess_123');
        },
    );
});

describe('UsersMobileService.registerDriver', () => {
    const dto = {
        fullName: 'Juan Dela Cruz',
        birthDate: '1990-07-02',
        phone: '+639171000002',
    };
    let findByClerkUserId: jest.Mock;
    let upsertProfile: jest.Mock;
    let service: UsersMobileService;

    beforeEach(() => {
        findByClerkUserId = jest.fn().mockResolvedValue(null);
        upsertProfile = jest.fn((role: string, input: object) =>
            Promise.resolve({ ...baseUser, ...input, role }),
        );
        service = new UsersMobileService(
            { findByClerkUserId, upsertProfile } as unknown as UsersRepository,
            {
                getUserContact: jest.fn().mockResolvedValue({
                    email: 'driver@example.com',
                    phone: null,
                }),
            } as unknown as ClerkService,
            avatars,
        );
    });

    it('creates a driver with the verified Clerk email and the given phone', async () => {
        const result = await service.registerDriver('user_123', dto);

        expect(upsertProfile).toHaveBeenCalledWith(
            'driver',
            expect.objectContaining({
                email: 'driver@example.com',
                phone: '+639171000002',
                birthDate: new Date('1990-07-02T00:00:00.000Z'),
            }),
        );
        expect(result.role).toBe('driver');
    });

    it('rejects drivers younger than 18', async () => {
        const year = new Date().getUTCFullYear() - 17;
        await expect(
            service.registerDriver('user_123', {
                ...dto,
                birthDate: `${year}-01-01`,
            }),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(upsertProfile).not.toHaveBeenCalled();
    });

    it('refuses to turn a commuter account into a driver', async () => {
        findByClerkUserId.mockResolvedValue(baseUser);
        await expect(
            service.registerDriver('user_123', dto),
        ).rejects.toBeInstanceOf(ConflictException);
    });
});
