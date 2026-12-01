import { Expose, Transform, Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
    MinLength,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import type {
    ApplicationEventType,
    ApplicationStatus,
    CorrectionTargetType,
    DocumentStatus,
    DocumentType,
    LicenseType,
    UserRole,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import type {
    ChecklistGroup,
    ChecklistSource,
} from '../services/application-rules-service';

export const APPLICATION_STATUSES = [
    'pending_review',
    'under_review',
    'correction_requested',
    'approved',
    'rejected',
] as const satisfies readonly ApplicationStatus[];

export const VEHICLE_TYPES = [
    'jeepney',
    'modern_jeepney',
    'bus',
    'uv_express',
] as const satisfies readonly VehicleType[];

export const DOCUMENT_DECISIONS = [
    'verified',
    'invalid',
    'correction_required',
] as const satisfies readonly DocumentStatus[];

export const CORRECTION_TARGET_TYPES = [
    'field',
    'document',
] as const satisfies readonly CorrectionTargetType[];

export const APPLICATION_SORT_FIELDS = [
    'submittedAt',
    'driverName',
    'reference',
    'status',
] as const;

export type ApplicationSortField = (typeof APPLICATION_SORT_FIELDS)[number];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class ListDriverApplicationsQueryDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn(APPLICATION_STATUSES, { message: 'Select a valid status' })
    status?: ApplicationStatus;

    @IsOptional()
    @IsIn(VEHICLE_TYPES, { message: 'Select a valid vehicle type' })
    vehicleType?: VehicleType;

    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    submittedFrom?: string;

    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Use the YYYY-MM-DD format' })
    submittedTo?: string;

    @IsOptional()
    @IsIn(APPLICATION_SORT_FIELDS)
    sort: ApplicationSortField = 'submittedAt';

    @IsOptional()
    @IsIn(['asc', 'desc'])
    order: 'asc' | 'desc' = 'desc';

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(50)
    pageSize: number = 10;
}

export class UpdateDocumentStatusDto {
    @IsIn(DOCUMENT_DECISIONS, { message: 'Select a valid document status' })
    status!: (typeof DOCUMENT_DECISIONS)[number];

    @ValidateIf((dto: UpdateDocumentStatusDto) => dto.status !== 'verified')
    @Transform(trimmed)
    @IsString({ message: 'Give a reason for this decision' })
    @MinLength(5, { message: 'Give a reason of at least 5 characters' })
    @MaxLength(500)
    reason?: string;
}

export class UpdateChecklistItemDto {
    @IsBoolean()
    checked!: boolean;
}

export class CreateNoteDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(1, { message: 'Write a note first' })
    @MaxLength(2000)
    body!: string;
}

export class ApproveApplicationDto {
    @IsOptional()
    @Transform(trimmed)
    @IsString()
    @MaxLength(500)
    note?: string;
}

export class CorrectionItemDto {
    @IsIn(CORRECTION_TARGET_TYPES)
    targetType!: CorrectionTargetType;

    @IsString()
    @MaxLength(50)
    target!: string;

    @Transform(trimmed)
    @IsString()
    @MinLength(5, { message: 'Explain what needs to be corrected' })
    @MaxLength(500)
    reason!: string;
}

export class RequestCorrectionsDto {
    @IsArray()
    @ArrayMinSize(1, { message: 'Add at least one correction item' })
    @ArrayMaxSize(20)
    @ValidateNested({ each: true })
    @Type(() => CorrectionItemDto)
    items!: CorrectionItemDto[];
}

export class RejectApplicationDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(10, { message: 'Give a reason of at least 10 characters' })
    @MaxLength(1000)
    reason!: string;
}

export class DriverApplicationListItemDto {
    @Expose() id!: string;
    @Expose() reference!: string;
    @Expose() status!: ApplicationStatus;
    @Expose() driverName!: string;
    @Expose() vehicleType!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() submittedAt!: string;
}

export class PaginatedDriverApplicationsDto {
    @Expose()
    @Type(() => DriverApplicationListItemDto)
    items!: DriverApplicationListItemDto[];

    @Expose() page!: number;
    @Expose() pageSize!: number;
    @Expose() total!: number;
    @Expose() totalPages!: number;
}

export class DriverApplicationStatsDto {
    @Expose() total!: number;
    @Expose() pendingReview!: number;
    @Expose() underReview!: number;
    @Expose() correctionRequested!: number;
    @Expose() approved!: number;
    @Expose() rejected!: number;
}

export class ApplicationDriverDto {
    @Expose() id!: string;
    @Expose() fullName!: string;
    @Expose() email!: string | null;
    @Expose() phone!: string | null;
    @Expose() birthDate!: string | null;
    @Expose() address!: string;
}

export class ApplicationLicenseDto {
    @Expose() number!: string;
    @Expose() type!: LicenseType;
    @Expose() expiry!: string;
    @Expose() isExpired!: boolean;
}

export class ApplicationVehicleDto {
    @Expose() type!: VehicleType;
    @Expose() plateNumber!: string;
    @Expose() make!: string;
    @Expose() model!: string;
    @Expose() year!: number | null;
    @Expose() color!: string | null;
    @Expose() passengerCapacity!: number;
    @Expose() preferredRoute!: string | null;
    @Expose() experienceYears!: number | null;
    @Expose() remarks!: string | null;
}

export class ApplicationDocumentDto {
    @Expose() id!: string;
    @Expose() type!: DocumentType;
    @Expose() label!: string;
    @Expose() group!: ChecklistGroup;
    @Expose() required!: boolean;
    @Expose() fileName!: string;
    @Expose() mimeType!: string;
    @Expose() sizeBytes!: number;
    @Expose() status!: DocumentStatus;
    @Expose() statusReason!: string | null;
    @Expose() reviewedByName!: string | null;
    @Expose() reviewedAt!: string | null;
    @Expose() uploadedAt!: string;
}

export class MissingDocumentDto {
    @Expose() type!: DocumentType;
    @Expose() label!: string;
    @Expose() group!: ChecklistGroup;
}

export class ChecklistItemDto {
    @Expose() key!: string;
    @Expose() group!: ChecklistGroup;
    @Expose() label!: string;
    @Expose() source!: ChecklistSource;
    @Expose() passed!: boolean;
}

export class ApplicationNoteDto {
    @Expose() id!: string;
    @Expose() body!: string;
    @Expose() authorName!: string;
    @Expose() createdAt!: string;
}

export class ApplicationCorrectionDto {
    @Expose() id!: string;
    @Expose() targetType!: CorrectionTargetType;
    @Expose() target!: string;
    @Expose() targetLabel!: string;
    @Expose() reason!: string;
    @Expose() requestedByName!: string;
    @Expose() requestedAt!: string;
}

export class ApplicationDecisionDto {
    @Expose() decidedAt!: string;
    @Expose() decidedByName!: string | null;
    @Expose() reason!: string | null;
}

export class ApprovalReadinessDto {
    @Expose() canApprove!: boolean;
    @Expose() blockers!: string[];
}

export class DriverApplicationDetailDto {
    @Expose() id!: string;
    @Expose() reference!: string;
    @Expose() status!: ApplicationStatus;
    @Expose() submittedAt!: string;
    @Expose() reviewStartedAt!: string | null;
    @Expose() updatedAt!: string;

    @Expose()
    @Type(() => ApplicationDriverDto)
    driver!: ApplicationDriverDto;

    @Expose()
    @Type(() => ApplicationLicenseDto)
    license!: ApplicationLicenseDto;

    @Expose()
    @Type(() => ApplicationVehicleDto)
    vehicle!: ApplicationVehicleDto;

    @Expose()
    @Type(() => ApplicationDocumentDto)
    documents!: ApplicationDocumentDto[];

    @Expose()
    @Type(() => MissingDocumentDto)
    missingDocuments!: MissingDocumentDto[];

    @Expose()
    @Type(() => ChecklistItemDto)
    checklist!: ChecklistItemDto[];

    @Expose()
    @Type(() => ApplicationNoteDto)
    notes!: ApplicationNoteDto[];

    @Expose()
    @Type(() => ApplicationCorrectionDto)
    openCorrections!: ApplicationCorrectionDto[];

    @Expose()
    @Type(() => ApplicationDecisionDto)
    decision!: ApplicationDecisionDto | null;

    @Expose()
    @Type(() => ApprovalReadinessDto)
    readiness!: ApprovalReadinessDto;
}

export class ApplicationEventDto {
    @Expose() id!: string;
    @Expose() type!: ApplicationEventType;
    @Expose() message!: string | null;
    @Expose() actorName!: string | null;
    @Expose() actorRole!: UserRole | null;
    @Expose() createdAt!: string;
}

export class DocumentUrlDto {
    @Expose() url!: string;
    @Expose() expiresAt!: string;
}
