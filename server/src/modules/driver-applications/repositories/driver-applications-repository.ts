import { Injectable } from '@nestjs/common';
import {
    ApplicationEventType,
    ApplicationStatus,
    CorrectionTargetType,
    DocumentStatus,
    DocumentType,
    Prisma,
    VehicleType,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';
import type { ApplicationSortField } from '../dto/driver-applications-admin-dto';
import type { StoredDocument } from '../services/document-upload-service';

export interface ApplicationListFilters {
    search?: string;
    referenceNumber?: number;
    status?: ApplicationStatus;
    vehicleType?: VehicleType;
    submittedFrom?: Date;
    submittedBefore?: Date;
    sort: ApplicationSortField;
    order: 'asc' | 'desc';
    skip: number;
    take: number;
}

export interface NewApplicationEvent {
    type: ApplicationEventType;
    message: string;
    metadata?: Prisma.InputJsonValue;
}

export interface NewCorrection {
    targetType: CorrectionTargetType;
    target: string;
    reason: string;
}

export type SubmissionFields = Pick<
    Prisma.DriverApplicationUncheckedCreateInput,
    | 'address'
    | 'licenseNumber'
    | 'licenseType'
    | 'licenseExpiry'
    | 'vehicleType'
    | 'plateNumber'
    | 'vehicleMake'
    | 'vehicleModel'
    | 'vehicleYear'
    | 'vehicleColor'
    | 'passengerCapacity'
    | 'preferredRoute'
    | 'experienceYears'
    | 'remarks'
>;

export interface NewSubmission {
    id: string;
    driverId: string;
    fields: SubmissionFields;
    documents: StoredDocument[];
    event: NewApplicationEvent;
}

const actorSelect = { select: { fullName: true, role: true } } as const;

const detailInclude = {
    driver: true,
    decidedBy: actorSelect,
    documents: {
        include: { reviewedBy: actorSelect },
        orderBy: { uploadedAt: 'asc' },
    },
    checks: true,
    notes: { include: { author: actorSelect }, orderBy: { createdAt: 'desc' } },
    corrections: {
        where: { resolvedAt: null },
        include: { requestedBy: actorSelect },
        orderBy: { requestedAt: 'asc' },
    },
} satisfies Prisma.DriverApplicationInclude;

export type ApplicationDetailRecord = Prisma.DriverApplicationGetPayload<{
    include: typeof detailInclude;
}>;

const statusInclude = {
    driver: true,
    documents: { orderBy: { uploadedAt: 'asc' } },
    corrections: {
        where: { resolvedAt: null },
        orderBy: { requestedAt: 'asc' },
    },
} satisfies Prisma.DriverApplicationInclude;

export type ApplicationStatusRecord = Prisma.DriverApplicationGetPayload<{
    include: typeof statusInclude;
}>;

const listSelect = {
    id: true,
    number: true,
    status: true,
    vehicleType: true,
    plateNumber: true,
    submittedAt: true,
    driver: { select: { fullName: true } },
} satisfies Prisma.DriverApplicationSelect;

export type ApplicationListRecord = Prisma.DriverApplicationGetPayload<{
    select: typeof listSelect;
}>;

export type ApplicationEventRecord = Prisma.ApplicationEventGetPayload<{
    include: { actor: typeof actorSelect };
}>;

export class DriverApplicationsWriter {
    constructor(
        private readonly tx: Prisma.TransactionClient,
        private readonly applicationId: string,
        private readonly actorId: string,
    ) {}

    get client(): Prisma.TransactionClient {
        return this.tx;
    }

    findDetail(): Promise<ApplicationDetailRecord | null> {
        return this.tx.driverApplication.findUnique({
            where: { id: this.applicationId },
            include: detailInclude,
        });
    }

    async transition(
        from: readonly ApplicationStatus[],
        data: Prisma.DriverApplicationUncheckedUpdateManyInput,
    ): Promise<boolean> {
        const { count } = await this.tx.driverApplication.updateMany({
            where: { id: this.applicationId, status: { in: [...from] } },
            data: { ...data, updatedAt: new Date() },
        });
        return count === 1;
    }

    async updateDocument(
        documentId: string,
        status: DocumentStatus,
        reason: string | null,
    ): Promise<void> {
        await this.tx.applicationDocument.update({
            where: { id: documentId, applicationId: this.applicationId },
            data: {
                status,
                statusReason: reason,
                reviewedById: this.actorId,
                reviewedAt: new Date(),
            },
        });
    }

    async markDocumentsForCorrection(
        reasons: { type: DocumentType; reason: string }[],
    ): Promise<void> {
        for (const { type, reason } of reasons) {
            await this.tx.applicationDocument.updateMany({
                where: { applicationId: this.applicationId, type },
                data: {
                    status: 'correction_required',
                    statusReason: reason,
                    reviewedById: this.actorId,
                    reviewedAt: new Date(),
                },
            });
        }
    }

    async setCheck(key: string, checked: boolean): Promise<void> {
        await this.tx.applicationCheck.upsert({
            where: {
                applicationId_key: { applicationId: this.applicationId, key },
            },
            create: {
                applicationId: this.applicationId,
                key,
                checked,
                updatedById: this.actorId,
            },
            update: { checked, updatedById: this.actorId },
        });
    }

    async addNote(body: string): Promise<void> {
        await this.tx.applicationNote.create({
            data: {
                applicationId: this.applicationId,
                authorId: this.actorId,
                body,
            },
        });
    }

    async addCorrections(items: NewCorrection[]): Promise<void> {
        await this.tx.applicationCorrection.createMany({
            data: items.map((item) => ({
                ...item,
                applicationId: this.applicationId,
                requestedById: this.actorId,
            })),
        });
    }

    async replaceDocuments(documents: StoredDocument[]): Promise<void> {
        for (const document of documents) {
            const { type, ...file } = document;
            await this.tx.applicationDocument.upsert({
                where: {
                    applicationId_type: {
                        applicationId: this.applicationId,
                        type,
                    },
                },
                create: { ...document, applicationId: this.applicationId },
                update: {
                    ...file,
                    status: 'pending_verification',
                    statusReason: null,
                    reviewedById: null,
                    reviewedAt: null,
                    uploadedAt: new Date(),
                },
            });
        }
    }

    async resolveCorrections(): Promise<void> {
        await this.tx.applicationCorrection.updateMany({
            where: { applicationId: this.applicationId, resolvedAt: null },
            data: { resolvedAt: new Date() },
        });
    }

    async recordEvents(events: NewApplicationEvent[]): Promise<void> {
        if (events.length === 0) return;
        await this.tx.applicationEvent.createMany({
            data: events.map((event) => ({
                ...event,
                applicationId: this.applicationId,
                actorId: this.actorId,
            })),
        });
    }
}

@Injectable()
export class DriverApplicationsRepository {
    constructor(private readonly prisma: PrismaService) {}

    async findPage(
        filters: ApplicationListFilters,
    ): Promise<{ rows: ApplicationListRecord[]; total: number }> {
        const where = this.buildWhere(filters);
        const [rows, total] = await this.prisma.$transaction([
            this.prisma.driverApplication.findMany({
                where,
                select: listSelect,
                orderBy: this.buildOrderBy(filters),
                skip: filters.skip,
                take: filters.take,
            }),
            this.prisma.driverApplication.count({ where }),
        ]);
        return { rows, total };
    }

    async countByStatus(): Promise<Map<ApplicationStatus, number>> {
        const groups = await this.prisma.driverApplication.groupBy({
            by: ['status'],
            _count: { _all: true },
        });
        return new Map(
            groups.map((group) => [group.status, group._count._all]),
        );
    }

    findDetail(id: string): Promise<ApplicationDetailRecord | null> {
        return this.prisma.driverApplication.findUnique({
            where: { id },
            include: detailInclude,
        });
    }

    async exists(id: string): Promise<boolean> {
        const found = await this.prisma.driverApplication.findUnique({
            where: { id },
            select: { id: true },
        });
        return found !== null;
    }

    findDocument(applicationId: string, documentId: string) {
        return this.prisma.applicationDocument.findFirst({
            where: { id: documentId, applicationId },
        });
    }

    findEvents(applicationId: string): Promise<ApplicationEventRecord[]> {
        return this.prisma.applicationEvent.findMany({
            where: { applicationId },
            include: { actor: actorSelect },
            orderBy: { createdAt: 'asc' },
        });
    }

    findLatestForDriver(
        driverId: string,
    ): Promise<ApplicationStatusRecord | null> {
        return this.prisma.driverApplication.findFirst({
            where: { driverId },
            include: statusInclude,
            orderBy: { submittedAt: 'desc' },
        });
    }

    async hasOpenApplication(driverId: string): Promise<boolean> {
        const open = await this.prisma.driverApplication.findFirst({
            where: { driverId, status: { not: 'rejected' } },
            select: { id: true },
        });
        return open !== null;
    }

    createSubmission(submission: NewSubmission): Promise<boolean> {
        const { id, driverId, fields, documents, event } = submission;
        return this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM users WHERE id = ${driverId}::uuid FOR UPDATE`;
            const open = await tx.driverApplication.findFirst({
                where: { driverId, status: { not: 'rejected' } },
                select: { id: true },
            });
            if (open) return false;

            await tx.driverApplication.create({
                data: {
                    id,
                    driverId,
                    ...fields,
                    documents: { create: documents },
                    events: { create: { ...event, actorId: driverId } },
                },
            });
            return true;
        });
    }

    write<T>(
        applicationId: string,
        actorId: string,
        work: (writer: DriverApplicationsWriter) => Promise<T>,
    ): Promise<T> {
        return this.prisma.$transaction((tx) =>
            work(new DriverApplicationsWriter(tx, applicationId, actorId)),
        );
    }

    private buildWhere(
        filters: ApplicationListFilters,
    ): Prisma.DriverApplicationWhereInput {
        const where: Prisma.DriverApplicationWhereInput = {
            status: filters.status,
            vehicleType: filters.vehicleType,
        };

        if (filters.submittedFrom || filters.submittedBefore) {
            where.submittedAt = {
                gte: filters.submittedFrom,
                lt: filters.submittedBefore,
            };
        }

        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { driver: { fullName: contains } },
                { plateNumber: contains },
                ...(filters.referenceNumber !== undefined
                    ? [{ number: filters.referenceNumber }]
                    : []),
            ];
        }

        return where;
    }

    private buildOrderBy(
        filters: ApplicationListFilters,
    ): Prisma.DriverApplicationOrderByWithRelationInput[] {
        const { order } = filters;
        const primary: Record<
            ApplicationSortField,
            Prisma.DriverApplicationOrderByWithRelationInput
        > = {
            submittedAt: { submittedAt: order },
            driverName: { driver: { fullName: order } },
            reference: { number: order },
            status: { status: order },
        };
        return [primary[filters.sort], { number: 'desc' }];
    }
}
