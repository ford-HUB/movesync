import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import type { UploadedFile } from '../../../shared/types/uploaded-file';
import { sniffFileType } from '../../../shared/utils/sniff-file-type';
import { UsersRepository } from '../repositories/users-repository';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_URL_TTL_SECONDS = 60 * 60;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export type AvatarView =
    | { kind: 'photo'; url: string; expiresAt: string }
    | { kind: 'preset'; presetId: string }
    | null;

@Injectable()
export class UserAvatarService {
    private readonly logger = new Logger(UserAvatarService.name);

    constructor(
        private readonly users: UsersRepository,
        private readonly storage: StorageService,
    ) {}

    async view(user: User): Promise<AvatarView> {
        if (user.avatarKey) {
            try {
                const signed = await this.storage.createReadUrl(
                    user.avatarKey,
                    {
                        expiresInSeconds: AVATAR_URL_TTL_SECONDS,
                    },
                );
                return {
                    kind: 'photo',
                    url: signed.url,
                    expiresAt: signed.expiresAt.toISOString(),
                };
            } catch (error) {
                this.logger.warn(
                    `Could not sign avatar URL: ${(error as Error).message}`,
                );
                return null;
            }
        }
        return user.avatarPresetId
            ? { kind: 'preset', presetId: user.avatarPresetId }
            : null;
    }

    async uploadPhoto(
        user: User,
        file: UploadedFile | undefined,
    ): Promise<User> {
        if (!file) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [{ path: 'avatar', message: 'Choose a photo' }],
            });
        }
        const type = sniffFileType(file.buffer);
        if (!type || !IMAGE_TYPES.includes(type.mimeType)) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [
                    { path: 'avatar', message: 'Use a JPG, PNG or WebP photo' },
                ],
            });
        }
        const key = `avatars/${user.id}/${randomUUID()}.${type.extension}`;
        await this.storage.putObject(key, file.buffer, type.mimeType);
        const updated = await this.users.setAvatar(user.id, {
            avatarKey: key,
            avatarPresetId: null,
        });
        await this.removeObject(user.avatarKey);
        return updated;
    }

    async setPreset(user: User, presetId: string): Promise<User> {
        const updated = await this.users.setAvatar(user.id, {
            avatarKey: null,
            avatarPresetId: presetId,
        });
        await this.removeObject(user.avatarKey);
        return updated;
    }

    async remove(user: User): Promise<User> {
        const updated = await this.users.setAvatar(user.id, {
            avatarKey: null,
            avatarPresetId: null,
        });
        await this.removeObject(user.avatarKey);
        return updated;
    }

    private async removeObject(key: string | null): Promise<void> {
        if (!key) return;
        try {
            await this.storage.deleteObjects([key]);
        } catch (error) {
            this.logger.warn(
                `Could not delete old avatar ${key}: ${(error as Error).message}`,
            );
        }
    }
}
