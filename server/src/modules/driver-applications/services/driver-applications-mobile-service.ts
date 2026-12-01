import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
    DocumentType,
    User,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import { DocumentUrlDto } from '../dto/driver-applications-admin-dto';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { UsersService } from '../../users/services/users-service';
import {
    MyDriverApplicationDto,
    ResubmitDriverApplicationDto,
    SubmitDriverApplicationDto,
} from '../dto/driver-applications-mobile-dto';
import {
    ApplicationStatusRecord,
    DriverApplicationsRepository,
    SubmissionFields,
} from '../repositories/driver-applications-repository';
import {
    ApplicationPresenterService,
    formatReference,
} from './application-presenter-service';
import {
    ApplicationRulesService,
    CORRECTABLE_FIELDS,
    CorrectableField,
    DOCUMENT_LABELS,
    SUBMISSION_REQUIRED_DOCUMENTS,
} from './application-rules-service';
import {
    DocumentFiles,
    DocumentUploadService,
    PreparedDocument,
} from './document-upload-service';

type FieldError = { path: string; message: string };

const VEHICLE_LABELS: Record<VehicleType, string> = {
    jeepney: 'Jeepney',
    modern_jeepney: 'Modern Jeepney',
    bus: 'Bus',
    uv_express: 'UV Express',
};

const PROFILE_FIELDS = ['fullName', 'phone', 'birthDate'] as const;
type ProfileField = (typeof PROFILE_FIELDS)[number];

const isProfileField = (field: string): field is ProfileField =>
    (PROFILE_FIELDS as readonly string[]).includes(field);

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

const validationError = (errors: FieldError[]) =>
    new BadRequestException({ message: 'Validation failed', errors });

@Injectable()
export class DriverApplicationsMobileService {
    constructor(
        private readonly applications: DriverApplicationsRepository,
        private readonly rules: ApplicationRulesService,
        private readonly presenter: ApplicationPresenterService,
        private readonly uploads: DocumentUploadService,
        private readonly users: UsersService,
        private readonly notifications: NotificationsService,
    ) {}

    async documentUrl(
        driver: User,
        type: DocumentType,
    ): Promise<DocumentUrlDto> {
        const record = await this.applications.findLatestForDriver(driver.id);
        const document = record?.documents.find((item) => item.type === type);
        if (!document) throw new NotFoundException('Document not found');
        return toDto(
            DocumentUrlDto,
            await this.uploads.readUrl(document.storageKey, document.mimeType),
        );
    }

    async mine(driver: User): Promise<MyDriverApplicationDto> {
        const record = await this.applications.findLatestForDriver(driver.id);
        return toDto(MyDriverApplicationDto, {
            application: record ? this.presenter.driverStatus(record) : null,
        });
    }

    async submit(
        driver: User,
        dto: SubmitDriverApplicationDto,
        files: DocumentFiles | undefined,
    ): Promise<MyDriverApplicationDto> {
        const documents = this.uploads.prepare(files);
        const missing = SUBMISSION_REQUIRED_DOCUMENTS.filter(
            (type) => !documents.some((document) => document.type === type),
        );
        const errors: FieldError[] = missing.map((type) => ({
            path: type,
            message: `Upload your ${DOCUMENT_LABELS[type]}`,
        }));
        const expiryError = this.licenseExpiryError(dto.licenseExpiry);
        if (expiryError) errors.push(expiryError);
        if (errors.length > 0) throw validationError(errors);

        if (await this.applications.hasOpenApplication(driver.id)) {
            throw this.alreadyOpen();
        }

        const id = randomUUID();
        const stored = await this.uploads.store(id, documents);
        let created: boolean;
        try {
            created = await this.applications.createSubmission({
                id,
                driverId: driver.id,
                fields: this.submissionFields(dto),
                documents: stored,
                event: {
                    type: 'submitted',
                    message: 'Submitted the application',
                },
            });
        } catch (error) {
            await this.uploads.discard(stored);
            throw error;
        }
        if (!created) {
            await this.uploads.discard(stored);
            throw this.alreadyOpen();
        }

        const result = await this.mine(driver);
        const application = result.application!;
        await this.notifications.notifyAdmins({
            type: 'application_submitted',
            title: 'New driver application',
            body: `${driver.fullName} submitted ${application.reference} · ${VEHICLE_LABELS[dto.vehicleType]} ${dto.plateNumber}`,
            applicationId: id,
        });
        return result;
    }

    async resubmit(
        driver: User,
        dto: ResubmitDriverApplicationDto,
        files: DocumentFiles | undefined,
    ): Promise<MyDriverApplicationDto> {
        const current = await this.applications.findLatestForDriver(driver.id);
        if (!current || current.status !== 'correction_requested') {
            throw new ConflictException(
                'Your application has no open correction requests. Pull to refresh for its latest status.',
            );
        }

        const documents = this.uploads.prepare(files);
        const changes = this.providedFields(dto);
        this.ensureMatchesCorrections(current, changes, documents);

        const profile = this.profileChanges(changes);
        if (Object.keys(profile).length > 0) {
            await this.users.updateProfile(driver.id, profile);
        }

        const stored = await this.uploads.store(current.id, documents);
        const resolved = current.corrections.map((correction) =>
            this.presenter.targetLabel(
                correction.targetType,
                correction.target,
            ),
        );
        try {
            await this.applications.write(
                current.id,
                driver.id,
                async (writer) => {
                    const moved = await writer.transition(
                        ['correction_requested'],
                        {
                            ...this.applicationChanges(changes),
                            status: 'pending_review',
                            reviewStartedAt: null,
                        },
                    );
                    if (!moved) {
                        throw new ConflictException(
                            'Your application was updated by an administrator. Pull to refresh and try again.',
                        );
                    }
                    await writer.replaceDocuments(stored);
                    await writer.resolveCorrections();
                    await writer.recordEvents([
                        {
                            type: 'resubmitted',
                            message: `Resubmitted corrections: ${resolved.join(', ')}`,
                            metadata: {
                                fields: Object.keys(changes),
                                documents: stored.map((d) => d.type),
                            },
                        },
                    ]);
                },
            );
        } catch (error) {
            await this.uploads.discard(stored);
            throw error;
        }

        await this.notifications.notifyAdmins({
            type: 'application_resubmitted',
            title: 'Corrections resubmitted',
            body: `${changes.fullName ?? driver.fullName} updated ${formatReference(current.number)}: ${resolved.join(', ')}`,
            applicationId: current.id,
        });
        return this.mine(driver);
    }

    private ensureMatchesCorrections(
        current: ApplicationStatusRecord,
        changes: Partial<Record<CorrectableField, unknown>>,
        documents: PreparedDocument[],
    ): void {
        const requestedFields = new Set(
            current.corrections
                .filter((c) => c.targetType === 'field')
                .map((c) => c.target),
        );
        const requestedDocuments = new Set(
            current.corrections
                .filter((c) => c.targetType === 'document')
                .map((c) => c.target),
        );
        const uploaded = new Set<string>(documents.map((d) => d.type));
        const errors: FieldError[] = [];

        for (const field of Object.keys(changes) as CorrectableField[]) {
            if (!requestedFields.has(field)) {
                errors.push({
                    path: field,
                    message: `${CORRECTABLE_FIELDS[field]} wasn't flagged for correction`,
                });
            }
        }
        for (const field of requestedFields) {
            if (!(field in changes)) {
                errors.push({
                    path: field,
                    message: `Update your ${this.presenter.targetLabel('field', field).toLowerCase()}`,
                });
            }
        }
        for (const type of uploaded) {
            if (!requestedDocuments.has(type)) {
                errors.push({
                    path: type,
                    message: `${DOCUMENT_LABELS[type as DocumentType]} wasn't flagged for correction`,
                });
            }
        }
        for (const type of requestedDocuments) {
            if (!uploaded.has(type)) {
                errors.push({
                    path: type,
                    message: `Upload a new ${this.presenter.targetLabel('document', type)}`,
                });
            }
        }

        if (typeof changes.licenseExpiry === 'string') {
            const expiryError = this.licenseExpiryError(changes.licenseExpiry);
            if (expiryError) errors.push(expiryError);
        }
        if (
            typeof changes.birthDate === 'string' &&
            toDate(changes.birthDate).getTime() >= Date.now()
        ) {
            errors.push({
                path: 'birthDate',
                message: 'Birth date must be in the past',
            });
        }

        if (errors.length > 0) throw validationError(errors);
    }

    private providedFields(
        dto: ResubmitDriverApplicationDto,
    ): Partial<Record<CorrectableField, string | number>> {
        const changes: Partial<Record<CorrectableField, string | number>> = {};
        for (const field of Object.keys(
            CORRECTABLE_FIELDS,
        ) as CorrectableField[]) {
            const value = dto[field];
            if (value !== undefined) changes[field] = value;
        }
        return changes;
    }

    private profileChanges(
        changes: Partial<Record<CorrectableField, string | number>>,
    ) {
        const profile: { fullName?: string; phone?: string; birthDate?: Date } =
            {};
        for (const [field, value] of Object.entries(changes)) {
            if (!isProfileField(field)) continue;
            if (field === 'birthDate')
                profile.birthDate = toDate(String(value));
            else profile[field] = String(value);
        }
        return profile;
    }

    private applicationChanges(
        changes: Partial<Record<CorrectableField, string | number>>,
    ): Partial<SubmissionFields> {
        const application: Record<string, unknown> = {};
        for (const [field, value] of Object.entries(changes)) {
            if (isProfileField(field)) continue;
            application[field] =
                field === 'licenseExpiry' ? toDate(String(value)) : value;
        }
        return application;
    }

    private submissionFields(
        dto: SubmitDriverApplicationDto,
    ): SubmissionFields {
        return {
            address: dto.address,
            licenseNumber: dto.licenseNumber,
            licenseType: dto.licenseType,
            licenseExpiry: toDate(dto.licenseExpiry),
            vehicleType: dto.vehicleType,
            plateNumber: dto.plateNumber,
            vehicleMake: dto.vehicleMake,
            vehicleModel: dto.vehicleModel,
            vehicleYear: dto.vehicleYear ?? null,
            vehicleColor: dto.vehicleColor ?? null,
            passengerCapacity: dto.passengerCapacity,
            preferredRoute: dto.preferredRoute ?? null,
            experienceYears: dto.experienceYears ?? null,
            remarks: dto.remarks ?? null,
        };
    }

    private licenseExpiryError(licenseExpiry: string): FieldError | null {
        return licenseExpiry < this.rules.today()
            ? {
                  path: 'licenseExpiry',
                  message:
                      'Your license has expired. Renew it before applying.',
              }
            : null;
    }

    private alreadyOpen() {
        return new ConflictException(
            'You already have a driver application in progress',
        );
    }
}
