import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { ClerkService } from '../../../infrastructures/clerk/clerk-service';
import { toDto } from '../../../shared/utils/to-dto';
import type { ClerkAuth } from '../../../shared/types/authenticated-request';
import {
    RegisterCommuterDto,
    RegisterDriverDto,
    SsoSignInResponseDto,
    UpdateProfileDto,
    UserResponseDto,
} from '../dto/users-mobile-dto';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { UsersRepository } from '../repositories/users-repository';
import type { UploadedFile } from '../../../shared/types/uploaded-file';
import { UserAvatarService } from './user-avatar-service';

const MIN_DRIVER_AGE = 18;

@Injectable()
export class UsersMobileService {
    constructor(
        private readonly users: UsersRepository,
        private readonly clerk: ClerkService,
        private readonly avatars: UserAvatarService,
    ) {}

    async present(user: User): Promise<UserResponseDto> {
        return toDto(UserResponseDto, {
            ...user,
            avatar: await this.avatars.view(user),
        });
    }

    async uploadAvatar(
        user: User,
        file: UploadedFile | undefined,
    ): Promise<UserResponseDto> {
        return this.present(await this.avatars.uploadPhoto(user, file));
    }

    async setAvatarPreset(
        user: User,
        presetId: string,
    ): Promise<UserResponseDto> {
        return this.present(await this.avatars.setPreset(user, presetId));
    }

    async removeAvatar(user: User): Promise<UserResponseDto> {
        return this.present(await this.avatars.remove(user));
    }

    async me(clerkUserId: string): Promise<UserResponseDto> {
        const user = await this.users.findByClerkUserId(clerkUserId);
        if (!user) {
            throw new NotFoundException(
                'Finish creating your MoveSync account to continue',
            );
        }
        return this.present(user);
    }

    async updateProfile(
        user: User,
        dto: UpdateProfileDto,
    ): Promise<UserResponseDto> {
        if (dto.birthDate && user.role === 'driver') {
            const birth = new Date(`${dto.birthDate}T00:00:00Z`);
            const adult = new Date(birth);
            adult.setUTCFullYear(adult.getUTCFullYear() + MIN_DRIVER_AGE);
            if (adult > new Date()) {
                throw new BadRequestException({
                    message: 'Validation failed',
                    errors: [
                        {
                            path: 'birthDate',
                            message: `Drivers must be at least ${MIN_DRIVER_AGE} years old`,
                        },
                    ],
                });
            }
        }
        const updated = await this.users.updateProfile(user.id, {
            fullName: dto.fullName,
            phone: dto.phone,
            gender: dto.gender,
            rideAlerts: dto.rideAlerts,
            birthDate: dto.birthDate
                ? new Date(`${dto.birthDate}T00:00:00Z`)
                : undefined,
        });
        return this.present(updated);
    }

    async verifySsoSignIn(auth: ClerkAuth): Promise<SsoSignInResponseDto> {
        const user = await this.users.findByClerkUserId(auth.clerkUserId);
        if (user && user.role !== 'commuter') {
            if (auth.sessionId) await this.clerk.revokeSession(auth.sessionId);
            throw new ForbiddenException(
                'Google and Facebook sign-in is for commuter accounts only. Please sign in with your email and password.',
            );
        }
        return toDto(SsoSignInResponseDto, {
            registered: !!user,
            user: user ? await this.present(user) : null,
        });
    }

    async registerCommuter(
        clerkUserId: string,
        dto: RegisterCommuterDto,
    ): Promise<UserResponseDto> {
        const birthDate = this.pastBirthDate(dto.birthDate);
        await this.ensureRole(clerkUserId, 'commuter');

        const contact = await this.clerk.getUserContact(clerkUserId);
        const user = await this.users.upsertProfile('commuter', {
            clerkUserId,
            fullName: dto.fullName,
            email: contact.email,
            phone: contact.phone ?? dto.phone ?? null,
            birthDate,
            gender: dto.gender,
        });
        return this.present(user);
    }

    async registerDriver(
        clerkUserId: string,
        dto: RegisterDriverDto,
    ): Promise<UserResponseDto> {
        const birthDate = this.pastBirthDate(dto.birthDate);
        if (this.ageOn(birthDate, new Date()) < MIN_DRIVER_AGE) {
            throw this.birthDateError(
                `Drivers must be at least ${MIN_DRIVER_AGE} years old`,
            );
        }
        await this.ensureRole(clerkUserId, 'driver');

        const contact = await this.clerk.getUserContact(clerkUserId);
        const user = await this.users.upsertProfile('driver', {
            clerkUserId,
            fullName: dto.fullName,
            email: contact.email,
            phone: dto.phone,
            birthDate,
            gender: null,
        });
        return this.present(user);
    }

    private async ensureRole(
        clerkUserId: string,
        role: 'commuter' | 'driver',
    ): Promise<void> {
        const existing = await this.users.findByClerkUserId(clerkUserId);
        if (existing && existing.role !== role) {
            throw new ConflictException(
                `This account is already registered as a ${existing.role}`,
            );
        }
    }

    private pastBirthDate(value: string): Date {
        const birthDate = new Date(`${value}T00:00:00.000Z`);
        if (birthDate.getTime() >= Date.now()) {
            throw this.birthDateError('Birth date must be in the past');
        }
        return birthDate;
    }

    private ageOn(birthDate: Date, now: Date): number {
        const age = now.getUTCFullYear() - birthDate.getUTCFullYear();
        const hadBirthday =
            now.getUTCMonth() > birthDate.getUTCMonth() ||
            (now.getUTCMonth() === birthDate.getUTCMonth() &&
                now.getUTCDate() >= birthDate.getUTCDate());
        return hadBirthday ? age : age - 1;
    }

    private birthDateError(message: string) {
        return new BadRequestException({
            message: 'Validation failed',
            errors: [{ path: 'birthDate', message }],
        });
    }
}
