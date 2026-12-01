import { Expose, Transform, Type } from 'class-transformer';
import {
    IsIn,
    IsString,
    MaxLength,
    MinLength,
    ValidateIf,
} from 'class-validator';
import type { DocumentStatus } from '../../../infrastructures/prisma/generated/client';

const MODEL_DECISIONS = ['verified', 'invalid', 'correction_required'] as const;

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class VehicleModelFileDto {
    @Expose() id!: string;
    @Expose() fileName!: string;
    @Expose() sizeBytes!: number;
    @Expose() status!: DocumentStatus;
    @Expose() statusReason!: string | null;
    @Expose() uploadedAt!: Date;
    @Expose() reviewedAt!: Date | null;
}

export class VehicleModelStateDto {
    @Expose() vehicleId!: string;

    @Expose()
    @Type(() => VehicleModelFileDto)
    active!: VehicleModelFileDto | null;

    @Expose()
    @Type(() => VehicleModelFileDto)
    submission!: VehicleModelFileDto | null;
}

export class ReviewVehicleModelDto {
    @IsIn(MODEL_DECISIONS, { message: 'Select a valid decision' })
    status!: (typeof MODEL_DECISIONS)[number];

    @ValidateIf((dto: ReviewVehicleModelDto) => dto.status !== 'verified')
    @Transform(trimmed)
    @IsString({ message: 'Give a reason for this decision' })
    @MinLength(5, { message: 'Give a reason of at least 5 characters' })
    @MaxLength(500)
    reason?: string;
}
