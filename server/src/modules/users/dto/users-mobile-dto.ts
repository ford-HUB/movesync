import { Expose, Transform, Type } from 'class-transformer';
import {
    IsBoolean,
    IsIn,
    IsISO8601,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';

export const GENDERS = ['male', 'female', 'prefer_not_to_say'] as const;
export type GenderValue = (typeof GENDERS)[number];

const normalizeName = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

export class RegisterCommuterDto {
    @Transform(normalizeName)
    @IsString()
    @MinLength(2, { message: 'Enter your full name' })
    @MaxLength(100, { message: 'Full name must be at most 100 characters' })
    fullName!: string;

    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use the YYYY-MM-DD format' })
    @IsISO8601({ strict: true }, { message: 'Enter a valid birth date' })
    birthDate!: string;

    @IsIn(GENDERS, { message: 'Select your gender' })
    gender!: GenderValue;

    @IsOptional()
    @Matches(/^\+639\d{9}$/, {
        message: 'Enter a valid PH mobile number (+639XXXXXXXXX)',
    })
    phone?: string;
}

export class RegisterDriverDto {
    @Transform(normalizeName)
    @IsString()
    @MinLength(2, { message: 'Enter your full name' })
    @MaxLength(100, { message: 'Full name must be at most 100 characters' })
    fullName!: string;

    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use the YYYY-MM-DD format' })
    @IsISO8601({ strict: true }, { message: 'Enter a valid birth date' })
    birthDate!: string;

    @Matches(/^\+639\d{9}$/, {
        message: 'Enter a valid PH mobile number (+639XXXXXXXXX)',
    })
    phone!: string;
}

export class UpdateProfileDto {
    @IsOptional()
    @Transform(normalizeName)
    @IsString()
    @MinLength(2, { message: 'Enter your full name' })
    @MaxLength(100, { message: 'Full name must be at most 100 characters' })
    fullName?: string;

    @IsOptional()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use the YYYY-MM-DD format' })
    @IsISO8601({ strict: true }, { message: 'Enter a valid birth date' })
    birthDate?: string;

    @IsOptional()
    @IsIn(GENDERS, { message: 'Select your gender' })
    gender?: GenderValue;

    @IsOptional()
    @Matches(/^\+639\d{9}$/, {
        message: 'Enter a valid PH mobile number (+639XXXXXXXXX)',
    })
    phone?: string;

    @IsOptional()
    @IsBoolean({ message: 'rideAlerts must be true or false' })
    rideAlerts?: boolean;
}

export class UserResponseDto {
    @Expose()
    id!: string;

    @Expose()
    role!: string;

    @Expose()
    fullName!: string;

    @Expose()
    email!: string | null;

    @Expose()
    phone!: string | null;

    @Expose()
    @Transform(({ obj }: { obj: { birthDate: Date | string | null } }) =>
        obj.birthDate instanceof Date
            ? obj.birthDate.toISOString().slice(0, 10)
            : (obj.birthDate ?? null),
    )
    birthDate!: string | null;

    @Expose()
    gender!: GenderValue | null;

    @Expose()
    createdAt!: Date;

    @Expose()
    rideAlerts!: boolean;

    @Expose()
    avatar!:
        | { kind: 'photo'; url: string; expiresAt: string }
        | { kind: 'preset'; presetId: string }
        | null;
}

export class SetAvatarPresetDto {
    @Matches(/^[a-z0-9-]{1,40}$/, { message: 'Choose a valid avatar' })
    presetId!: string;
}

export class SsoSignInResponseDto {
    @Expose()
    registered!: boolean;

    @Expose()
    @Type(() => UserResponseDto)
    user!: UserResponseDto | null;
}
