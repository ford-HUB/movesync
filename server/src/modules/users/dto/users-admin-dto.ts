import { Expose, Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class AdminProfileResponseDto {
    @Expose()
    id!: string;

    @Expose()
    role!: string;

    @Expose()
    fullName!: string;

    @Expose()
    email!: string | null;
}

export class UpdateAdminProfileDto {
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
    )
    @IsString()
    @MinLength(2, { message: 'Enter your full name' })
    @MaxLength(100, { message: 'Full name must be at most 100 characters' })
    fullName!: string;
}
