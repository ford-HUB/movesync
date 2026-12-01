import { applyDecorators } from '@nestjs/common';
import { Expose, Transform, Type } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsISO8601,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
    MinLength,
} from 'class-validator';
import type {
    ApplicationStatus,
    CorrectionTargetType,
    DocumentStatus,
    DocumentType,
    LicenseType,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { DOCUMENT_UPLOAD_TYPES } from '../services/document-upload-service';
import { VEHICLE_TYPES } from './driver-applications-admin-dto';

export const LICENSE_TYPES = [
    'professional',
    'non_professional',
] as const satisfies readonly LicenseType[];

const MAX_VEHICLE_YEAR = new Date().getFullYear() + 1;

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

const upperTrimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string'
        ? value.trim().replace(/\s+/g, ' ').toUpperCase()
        : value;

const plate = ({ value }: { value: unknown }) =>
    typeof value === 'string'
        ? value
              .toUpperCase()
              .replace(/\s+/g, '')
              .replace(/^([A-Z]{3})(\d{3,4})$/, '$1 $2')
        : value;

const text = (min: number, max: number, label: string) =>
    applyDecorators(
        Transform(trimmed),
        IsString(),
        MinLength(min, { message: `Enter the ${label}` }),
        MaxLength(max, {
            message: `The ${label} must be at most ${max} characters`,
        }),
    );

const isoDate = (message: string) =>
    applyDecorators(
        Matches(/^\d{4}-\d{2}-\d{2}$/, {
            message: 'Use the YYYY-MM-DD format',
        }),
        IsISO8601({ strict: true }, { message }),
    );

const FullName = () => text(2, 100, 'full name');
const Phone = () =>
    Matches(/^\+639\d{9}$/, {
        message: 'Enter a valid PH mobile number (+639XXXXXXXXX)',
    });
const BirthDate = () => isoDate('Enter a valid birth date');
const Address = () => text(5, 200, 'address');
const LicenseNumber = () =>
    applyDecorators(
        Transform(upperTrimmed),
        Matches(/^[A-Z]\d{2}-\d{2}-\d{6}$/, {
            message: 'Use the license format N01-23-456789',
        }),
    );
const License = () =>
    IsIn(LICENSE_TYPES, { message: 'Select your license type' });
const LicenseExpiry = () => isoDate('Enter a valid license expiration date');
const Vehicle = () =>
    IsIn(VEHICLE_TYPES, { message: 'Select a valid vehicle type' });
const PlateNumber = () =>
    applyDecorators(
        Transform(plate),
        Matches(/^[A-Z]{3} \d{3,4}$/, {
            message: 'Use the plate format ABC 1234',
        }),
    );
const VehicleMake = () => text(2, 50, 'vehicle make');
const VehicleModel = () => text(1, 50, 'vehicle model');
const VehicleYear = () =>
    applyDecorators(
        Type(() => Number),
        IsInt({ message: 'Enter a valid vehicle year' }),
        Min(1970, { message: 'Enter a valid vehicle year' }),
        Max(MAX_VEHICLE_YEAR, { message: 'Enter a valid vehicle year' }),
    );
const VehicleColor = () => text(2, 30, 'vehicle color');
const Capacity = () =>
    applyDecorators(
        Type(() => Number),
        IsInt({ message: 'Enter the number of seats' }),
        Min(4, { message: 'Passenger capacity must be at least 4' }),
        Max(60, { message: 'Passenger capacity must be at most 60' }),
    );
const PreferredRoute = () => text(2, 100, 'preferred route');
const ExperienceYears = () =>
    applyDecorators(
        Type(() => Number),
        IsInt({ message: 'Enter your years of driving experience' }),
        Min(0, { message: 'Experience cannot be negative' }),
        Max(60, { message: 'Experience must be at most 60 years' }),
    );
const Remarks = () => text(2, 500, 'remarks');

export class SubmitDriverApplicationDto {
    @Address() address!: string;
    @LicenseNumber() licenseNumber!: string;
    @License() licenseType!: LicenseType;
    @LicenseExpiry() licenseExpiry!: string;
    @Vehicle() vehicleType!: VehicleType;
    @PlateNumber() plateNumber!: string;
    @VehicleMake() vehicleMake!: string;
    @VehicleModel() vehicleModel!: string;
    @IsOptional() @VehicleYear() vehicleYear?: number;
    @IsOptional() @VehicleColor() vehicleColor?: string;
    @Capacity() passengerCapacity!: number;
    @IsOptional() @PreferredRoute() preferredRoute?: string;
    @IsOptional() @ExperienceYears() experienceYears?: number;
    @IsOptional() @Remarks() remarks?: string;
}

export class ResubmitDriverApplicationDto {
    @IsOptional() @FullName() fullName?: string;
    @IsOptional() @Phone() phone?: string;
    @IsOptional() @BirthDate() birthDate?: string;
    @IsOptional() @Address() address?: string;
    @IsOptional() @LicenseNumber() licenseNumber?: string;
    @IsOptional() @License() licenseType?: LicenseType;
    @IsOptional() @LicenseExpiry() licenseExpiry?: string;
    @IsOptional() @Vehicle() vehicleType?: VehicleType;
    @IsOptional() @PlateNumber() plateNumber?: string;
    @IsOptional() @VehicleMake() vehicleMake?: string;
    @IsOptional() @VehicleModel() vehicleModel?: string;
    @IsOptional() @VehicleYear() vehicleYear?: number;
    @IsOptional() @VehicleColor() vehicleColor?: string;
    @IsOptional() @Capacity() passengerCapacity?: number;
}

export class DriverApplicationValuesDto {
    @Expose() fullName!: string;
    @Expose() phone!: string | null;
    @Expose() birthDate!: string | null;
    @Expose() address!: string;
    @Expose() licenseNumber!: string;
    @Expose() licenseType!: LicenseType;
    @Expose() licenseExpiry!: string;
    @Expose() vehicleType!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() vehicleMake!: string;
    @Expose() vehicleModel!: string;
    @Expose() vehicleYear!: number | null;
    @Expose() vehicleColor!: string | null;
    @Expose() passengerCapacity!: number;
    @Expose() preferredRoute!: string | null;
    @Expose() experienceYears!: number | null;
    @Expose() remarks!: string | null;
}

export class DriverCorrectionDto {
    @Expose() targetType!: CorrectionTargetType;
    @Expose() target!: string;
    @Expose() targetLabel!: string;
    @Expose() reason!: string;
    @Expose() requestedAt!: string;
}

export class DriverDocumentStatusDto {
    @Expose() type!: DocumentType;
    @Expose() label!: string;
    @Expose() status!: DocumentStatus;
    @Expose() uploadedAt!: string;
}

export class DriverDecisionDto {
    @Expose() decidedAt!: string;
    @Expose() reason!: string | null;
}

export class DriverApplicationStatusDto {
    @Expose() id!: string;
    @Expose() reference!: string;
    @Expose() status!: ApplicationStatus;
    @Expose() submittedAt!: string;
    @Expose() updatedAt!: string;

    @Expose()
    @Type(() => DriverDecisionDto)
    decision!: DriverDecisionDto | null;

    @Expose()
    @Type(() => DriverCorrectionDto)
    corrections!: DriverCorrectionDto[];

    @Expose()
    @Type(() => DriverDocumentStatusDto)
    documents!: DriverDocumentStatusDto[];

    @Expose()
    @Type(() => DriverApplicationValuesDto)
    values!: DriverApplicationValuesDto;
}

export class MyDriverApplicationDto {
    @Expose()
    @Type(() => DriverApplicationStatusDto)
    application!: DriverApplicationStatusDto | null;
}

export class DocumentTypeParamDto {
    @IsIn(DOCUMENT_UPLOAD_TYPES, { message: 'Unknown document type' })
    type!: DocumentType;
}
