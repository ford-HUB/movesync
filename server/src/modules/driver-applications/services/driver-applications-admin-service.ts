import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
    StreamableFile,
    UnprocessableEntityException,
} from '@nestjs/common';
import type {
    ApplicationStatus,
    DocumentType,
    User,
} from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import type { NewNotification } from '../../notifications/repositories/notifications-repository';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { VehiclesService } from '../../vehicles/services/vehicles-service';
import { toDto } from '../../../shared/utils/to-dto';
import {
    APPLICATION_STATUSES,
    ApplicationEventDto,
    ApproveApplicationDto,
    CreateNoteDto,
    DocumentUrlDto,
    DriverApplicationDetailDto,
    DriverApplicationStatsDto,
    ListDriverApplicationsQueryDto,
    PaginatedDriverApplicationsDto,
    RejectApplicationDto,
    RequestCorrectionsDto,
    UpdateChecklistItemDto,
    UpdateDocumentStatusDto,
} from '../dto/driver-applications-admin-dto';
import {
    DriverApplicationsRepository,
    DriverApplicationsWriter,
    NewApplicationEvent,
} from '../repositories/driver-applications-repository';
import {
    ApplicationPresenterService,
    parseReference,
} from './application-presenter-service';
import {
    ApplicationRulesService,
    CHECKLIST,
    CORRECTABLE_FIELDS,
    DOCUMENT_LABELS,
    REJECTABLE_STATUSES,
    REVIEWABLE_STATUSES,
} from './application-rules-service';

const DOCUMENT_URL_TTL_SECONDS = 300;
const MANILA_OFFSET = '+08:00';
const DAY_MS = 24 * 60 * 60 * 1000;

const STALE_MESSAGE =
    'This application was changed by someone else or is no longer open for review. Refresh to see its latest status.';

const DOCUMENT_EVENTS = {
    verified: { type: 'document_verified', verb: 'Verified' },
    invalid: { type: 'document_invalidated', verb: 'Marked invalid' },
    correction_required: {
        type: 'document_correction_requested',
        verb: 'Requested a correction for',
    },
} as const;

function verifiedModelOf(
    documents: {
        type: DocumentType;
        status: string;
        storageKey: string;
        fileName: string;
        sizeBytes: number;
        reviewedById: string | null;
    }[],
) {
    const model = documents.find(
        (document) =>
            document.type === 'vehicle_model' && document.status === 'verified',
    );
    return model
        ? {
              storageKey: model.storageKey,
              fileName: model.fileName,
              sizeBytes: model.sizeBytes,
              reviewedById: model.reviewedById,
          }
        : null;
}

@Injectable()
export class DriverApplicationsAdminService {
    constructor(
        private readonly applications: DriverApplicationsRepository,
        private readonly rules: ApplicationRulesService,
        private readonly presenter: ApplicationPresenterService,
        private readonly storage: StorageService,
        private readonly vehicles: VehiclesService,
        private readonly notifications: NotificationsService,
    ) {}

    async list(
        query: ListDriverApplicationsQueryDto,
    ): Promise<PaginatedDriverApplicationsDto> {
        const submittedFrom = query.submittedFrom
            ? this.manilaStartOfDay(query.submittedFrom)
            : undefined;
        const submittedBefore = query.submittedTo
            ? new Date(
                  this.manilaStartOfDay(query.submittedTo).getTime() + DAY_MS,
              )
            : undefined;
        if (
            submittedFrom &&
            submittedBefore &&
            submittedFrom >= submittedBefore
        ) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [
                    {
                        path: 'submittedTo',
                        message:
                            'The end date must be on or after the start date',
                    },
                ],
            });
        }

        const { rows, total } = await this.applications.findPage({
            search: query.search || undefined,
            referenceNumber: query.search
                ? parseReference(query.search)
                : undefined,
            status: query.status,
            vehicleType: query.vehicleType,
            submittedFrom,
            submittedBefore,
            sort: query.sort,
            order: query.order,
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });

        return toDto(PaginatedDriverApplicationsDto, {
            items: rows.map((row) => this.presenter.listItem(row)),
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        });
    }

    async stats(): Promise<DriverApplicationStatsDto> {
        const counts = await this.applications.countByStatus();
        const count = (status: ApplicationStatus) => counts.get(status) ?? 0;
        return toDto(DriverApplicationStatsDto, {
            total: APPLICATION_STATUSES.reduce(
                (sum, status) => sum + count(status),
                0,
            ),
            pendingReview: count('pending_review'),
            underReview: count('under_review'),
            correctionRequested: count('correction_requested'),
            approved: count('approved'),
            rejected: count('rejected'),
        });
    }

    async detail(id: string): Promise<DriverApplicationDetailDto> {
        const record = await this.applications.findDetail(id);
        if (!record) throw new NotFoundException('Application not found');
        return this.presenter.detail(record);
    }

    async history(id: string): Promise<ApplicationEventDto[]> {
        await this.ensureExists(id);
        const events = await this.applications.findEvents(id);
        return events.map((event) => this.presenter.event(event));
    }

    async documentUrl(id: string, documentId: string): Promise<DocumentUrlDto> {
        const document = await this.applications.findDocument(id, documentId);
        if (!document) throw new NotFoundException('Document not found');
        const signed = await this.storage.createReadUrl(document.storageKey, {
            expiresInSeconds: DOCUMENT_URL_TTL_SECONDS,
            contentType: document.mimeType,
        });
        return toDto(DocumentUrlDto, {
            url: signed.url,
            expiresAt: signed.expiresAt.toISOString(),
        });
    }

    async documentFile(id: string, documentId: string): Promise<StreamableFile> {
        const document = await this.applications.findDocument(id, documentId);
        if (!document) throw new NotFoundException('Document not found');
        const buffer = await this.storage.getObject(document.storageKey);
        return new StreamableFile(buffer, {
            type: document.mimeType,
            length: buffer.length,
            disposition: 'inline',
        });
    }

    updateDocumentStatus(
        id: string,
        documentId: string,
        dto: UpdateDocumentStatusDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.review(id, admin, async (writer) => {
            const record = await this.mustFind(writer);
            const document = record.documents.find((d) => d.id === documentId);
            if (!document) throw new NotFoundException('Document not found');

            const reason = dto.status === 'verified' ? null : dto.reason!;
            await writer.updateDocument(document.id, dto.status, reason);

            const { type, verb } = DOCUMENT_EVENTS[dto.status];
            const label = DOCUMENT_LABELS[document.type];
            return [
                {
                    type,
                    message: reason
                        ? `${verb} ${label}: ${reason}`
                        : `${verb} ${label}`,
                    metadata: { documentId, documentType: document.type },
                },
            ];
        });
    }

    updateChecklistItem(
        id: string,
        key: string,
        dto: UpdateChecklistItemDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        const item = CHECKLIST.find((entry) => entry.key === key);
        if (!item) throw new NotFoundException('Checklist item not found');
        if (!this.rules.isManualCheck(key)) {
            throw new UnprocessableEntityException(
                'This checklist item is checked automatically from the submitted data',
            );
        }

        return this.review(id, admin, async (writer) => {
            await writer.setCheck(key, dto.checked);
            return [
                {
                    type: 'checklist_updated',
                    message: `${dto.checked ? 'Checked' : 'Unchecked'} "${item.label}"`,
                    metadata: { key, checked: dto.checked },
                },
            ];
        });
    }

    async addNote(
        id: string,
        dto: CreateNoteDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        await this.ensureExists(id);
        await this.applications.write(id, admin.id, async (writer) => {
            await writer.addNote(dto.body);
            await writer.recordEvents([
                { type: 'note_added', message: 'Added a review note' },
            ]);
        });
        return this.detail(id);
    }

    async approve(
        id: string,
        dto: ApproveApplicationDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        const driverId = await this.applications.write(
            id,
            admin.id,
            async (writer) => {
                const record = await this.mustFind(writer);
                const readiness = this.rules.approvalReadiness(
                    this.presenter.snapshot(record),
                );
                if (!readiness.canApprove) {
                    throw new UnprocessableEntityException({
                        message:
                            'This application cannot be approved yet. Resolve the remaining requirements first.',
                        errors: readiness.blockers.map((message) => ({
                            path: 'readiness',
                            message,
                        })),
                    });
                }

                const approved = await writer.transition(REVIEWABLE_STATUSES, {
                    status: 'approved',
                    decidedAt: new Date(),
                    decidedById: admin.id,
                    decisionReason: dto.note || null,
                });
                if (!approved) throw new ConflictException(STALE_MESSAGE);

                await writer.recordEvents([
                    {
                        type: 'approved',
                        message: dto.note
                            ? `Approved the application: ${dto.note}`
                            : 'Approved the application',
                    },
                ]);

                await this.vehicles.createFromApplication(writer.client, {
                    driverId: record.driverId,
                    applicationId: record.id,
                    type: record.vehicleType,
                    plateNumber: record.plateNumber,
                    make: record.vehicleMake,
                    model: record.vehicleModel,
                    year: record.vehicleYear,
                    color: record.vehicleColor,
                    capacity: record.passengerCapacity,
                    modelFile: verifiedModelOf(record.documents),
                });
                return record.driverId;
            },
        );
        await this.notifications.notifyUsers([driverId], {
            type: 'application_approved',
            title: 'Registration approved',
            body: 'Your driver registration was approved. You can start trips once a route is assigned to your vehicle.',
            applicationId: id,
        });
        return this.detail(id);
    }

    async requestCorrections(
        id: string,
        dto: RequestCorrectionsDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        const invalid = dto.items.findIndex(
            (item) =>
                !(item.targetType === 'document'
                    ? item.target in DOCUMENT_LABELS
                    : item.target in CORRECTABLE_FIELDS),
        );
        if (invalid !== -1) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [
                    {
                        path: `items.${invalid}.target`,
                        message: 'Select a field or document to correct',
                    },
                ],
            });
        }

        const items = this.dedupe(dto.items);

        await this.applications.write(id, admin.id, async (writer) => {
            await this.mustFind(writer);
            const moved = await writer.transition(REVIEWABLE_STATUSES, {
                status: 'correction_requested',
            });
            if (!moved) throw new ConflictException(STALE_MESSAGE);

            await writer.addCorrections(items);
            await writer.markDocumentsForCorrection(
                items
                    .filter((item) => item.targetType === 'document')
                    .map((item) => ({
                        type: item.target as DocumentType,
                        reason: item.reason,
                    })),
            );
            await writer.recordEvents([
                {
                    type: 'corrections_requested',
                    message: `Requested corrections: ${items
                        .map((item) =>
                            this.presenter.targetLabel(
                                item.targetType,
                                item.target,
                            ),
                        )
                        .join(', ')}`,
                    metadata: {
                        items: items.map((item) => ({
                            targetType: item.targetType,
                            target: item.target,
                            reason: item.reason,
                        })),
                    },
                },
            ]);
        });
        await this.notifyDriver(id, {
            type: 'corrections_requested',
            title: 'Corrections requested',
            body: 'An administrator asked you to correct some details or documents in your registration.',
        });
        return this.detail(id);
    }

    async reject(
        id: string,
        dto: RejectApplicationDto,
        admin: User,
    ): Promise<DriverApplicationDetailDto> {
        await this.applications.write(id, admin.id, async (writer) => {
            await this.mustFind(writer);
            const rejected = await writer.transition(REJECTABLE_STATUSES, {
                status: 'rejected',
                decidedAt: new Date(),
                decidedById: admin.id,
                decisionReason: dto.reason,
            });
            if (!rejected) throw new ConflictException(STALE_MESSAGE);

            await writer.recordEvents([
                {
                    type: 'rejected',
                    message: `Rejected the application: ${dto.reason}`,
                },
            ]);
        });
        await this.notifyDriver(id, {
            type: 'application_rejected',
            title: 'Registration not approved',
            body: dto.reason,
        });
        return this.detail(id);
    }

    private async notifyDriver(
        applicationId: string,
        notification: Pick<NewNotification, 'type' | 'title' | 'body'>,
    ): Promise<void> {
        const record = await this.applications.findDetail(applicationId);
        if (!record) return;
        await this.notifications.notifyUsers([record.driverId], {
            ...notification,
            applicationId,
        });
    }

    private async review(
        id: string,
        admin: User,
        action: (
            writer: DriverApplicationsWriter,
        ) => Promise<NewApplicationEvent[]>,
    ): Promise<DriverApplicationDetailDto> {
        await this.applications.write(id, admin.id, async (writer) => {
            await this.mustFind(writer);
            const started = await writer.transition(['pending_review'], {
                status: 'under_review',
                reviewStartedAt: new Date(),
            });
            const open =
                started || (await writer.transition(REVIEWABLE_STATUSES, {}));
            if (!open) throw new ConflictException(STALE_MESSAGE);

            const events = await action(writer);
            await writer.recordEvents([
                ...(started
                    ? [
                          {
                              type: 'review_started' as const,
                              message: 'Started reviewing the application',
                          },
                      ]
                    : []),
                ...events,
            ]);
        });
        return this.detail(id);
    }

    private async mustFind(writer: DriverApplicationsWriter) {
        const record = await writer.findDetail();
        if (!record) throw new NotFoundException('Application not found');
        return record;
    }

    private async ensureExists(id: string): Promise<void> {
        if (!(await this.applications.exists(id))) {
            throw new NotFoundException('Application not found');
        }
    }

    private dedupe<T extends { targetType: string; target: string }>(
        items: T[],
    ): T[] {
        const seen = new Map<string, T>();
        for (const item of items) {
            seen.set(`${item.targetType}:${item.target}`, item);
        }
        return [...seen.values()];
    }

    private manilaStartOfDay(date: string): Date {
        return new Date(`${date}T00:00:00${MANILA_OFFSET}`);
    }
}
