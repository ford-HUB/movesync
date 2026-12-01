import { Injectable } from '@nestjs/common';
import type { DocumentType } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import {
    ApplicationEventDto,
    DriverApplicationDetailDto,
    DriverApplicationListItemDto,
} from '../dto/driver-applications-admin-dto';
import { DriverApplicationStatusDto } from '../dto/driver-applications-mobile-dto';
import type {
    ApplicationDetailRecord,
    ApplicationEventRecord,
    ApplicationListRecord,
    ApplicationStatusRecord,
} from '../repositories/driver-applications-repository';
import {
    ApplicationRulesService,
    CORRECTABLE_FIELDS,
    CorrectableField,
    DOCUMENT_GROUPS,
    DOCUMENT_LABELS,
    REQUIRED_DOCUMENTS,
    ReviewSnapshot,
} from './application-rules-service';

const iso = (date: Date) => date.toISOString();
const isoOrNull = (date: Date | null) => (date ? date.toISOString() : null);
const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

export const formatReference = (number: number) =>
    `APP-${String(number).padStart(6, '0')}`;

export const parseReference = (value: string): number | undefined => {
    const match = /^(?:app-?)?0*(\d{1,9})$/i.exec(value.trim());
    return match ? Number(match[1]) : undefined;
};

@Injectable()
export class ApplicationPresenterService {
    constructor(private readonly rules: ApplicationRulesService) {}

    snapshot(record: ApplicationDetailRecord): ReviewSnapshot {
        return {
            application: record,
            driver: record.driver,
            documents: record.documents,
            checks: record.checks,
        };
    }

    listItem(record: ApplicationListRecord): DriverApplicationListItemDto {
        return toDto(DriverApplicationListItemDto, {
            id: record.id,
            reference: formatReference(record.number),
            status: record.status,
            driverName: record.driver.fullName,
            vehicleType: record.vehicleType,
            plateNumber: record.plateNumber,
            submittedAt: iso(record.submittedAt),
        });
    }

    detail(record: ApplicationDetailRecord): DriverApplicationDetailDto {
        const snapshot = this.snapshot(record);
        const today = this.rules.today();
        const submittedTypes = new Set(record.documents.map((d) => d.type));
        const isFinal =
            record.status === 'approved' || record.status === 'rejected';

        return toDto(DriverApplicationDetailDto, {
            id: record.id,
            reference: formatReference(record.number),
            status: record.status,
            submittedAt: iso(record.submittedAt),
            reviewStartedAt: isoOrNull(record.reviewStartedAt),
            updatedAt: iso(record.updatedAt),
            driver: {
                id: record.driver.id,
                fullName: record.driver.fullName,
                email: record.driver.email,
                phone: record.driver.phone,
                birthDate: record.driver.birthDate
                    ? dateOnly(record.driver.birthDate)
                    : null,
                address: record.address,
            },
            license: {
                number: record.licenseNumber,
                type: record.licenseType,
                expiry: dateOnly(record.licenseExpiry),
                isExpired: dateOnly(record.licenseExpiry) < today,
            },
            vehicle: {
                type: record.vehicleType,
                plateNumber: record.plateNumber,
                make: record.vehicleMake,
                model: record.vehicleModel,
                year: record.vehicleYear,
                color: record.vehicleColor,
                passengerCapacity: record.passengerCapacity,
                preferredRoute: record.preferredRoute,
                experienceYears: record.experienceYears,
                remarks: record.remarks,
            },
            documents: record.documents.map((document) => ({
                id: document.id,
                type: document.type,
                label: DOCUMENT_LABELS[document.type],
                group: DOCUMENT_GROUPS[document.type],
                required: REQUIRED_DOCUMENTS.includes(document.type),
                fileName: document.fileName,
                mimeType: document.mimeType,
                sizeBytes: document.sizeBytes,
                status: document.status,
                statusReason: document.statusReason,
                reviewedByName: document.reviewedBy?.fullName ?? null,
                reviewedAt: isoOrNull(document.reviewedAt),
                uploadedAt: iso(document.uploadedAt),
            })),
            missingDocuments: REQUIRED_DOCUMENTS.filter(
                (type) => !submittedTypes.has(type),
            ).map((type) => ({
                type,
                label: DOCUMENT_LABELS[type],
                group: DOCUMENT_GROUPS[type],
            })),
            checklist: this.rules.evaluateChecklist(snapshot),
            notes: record.notes.map((note) => ({
                id: note.id,
                body: note.body,
                authorName: note.author.fullName,
                createdAt: iso(note.createdAt),
            })),
            openCorrections: record.corrections.map((correction) => ({
                id: correction.id,
                targetType: correction.targetType,
                target: correction.target,
                targetLabel: this.targetLabel(
                    correction.targetType,
                    correction.target,
                ),
                reason: correction.reason,
                requestedByName: correction.requestedBy.fullName,
                requestedAt: iso(correction.requestedAt),
            })),
            decision:
                isFinal && record.decidedAt
                    ? {
                          decidedAt: iso(record.decidedAt),
                          decidedByName: record.decidedBy?.fullName ?? null,
                          reason: record.decisionReason,
                      }
                    : null,
            readiness: this.rules.approvalReadiness(snapshot),
        });
    }

    driverStatus(record: ApplicationStatusRecord): DriverApplicationStatusDto {
        const isFinal =
            record.status === 'approved' || record.status === 'rejected';
        return toDto(DriverApplicationStatusDto, {
            id: record.id,
            reference: formatReference(record.number),
            status: record.status,
            submittedAt: iso(record.submittedAt),
            updatedAt: iso(record.updatedAt),
            decision:
                isFinal && record.decidedAt
                    ? {
                          decidedAt: iso(record.decidedAt),
                          reason: record.decisionReason,
                      }
                    : null,
            corrections: record.corrections.map((correction) => ({
                targetType: correction.targetType,
                target: correction.target,
                targetLabel: this.targetLabel(
                    correction.targetType,
                    correction.target,
                ),
                reason: correction.reason,
                requestedAt: iso(correction.requestedAt),
            })),
            documents: record.documents.map((document) => ({
                type: document.type,
                label: DOCUMENT_LABELS[document.type],
                status: document.status,
                uploadedAt: iso(document.uploadedAt),
            })),
            values: {
                fullName: record.driver.fullName,
                phone: record.driver.phone,
                birthDate: record.driver.birthDate
                    ? dateOnly(record.driver.birthDate)
                    : null,
                address: record.address,
                licenseNumber: record.licenseNumber,
                licenseType: record.licenseType,
                licenseExpiry: dateOnly(record.licenseExpiry),
                vehicleType: record.vehicleType,
                plateNumber: record.plateNumber,
                vehicleMake: record.vehicleMake,
                vehicleModel: record.vehicleModel,
                vehicleYear: record.vehicleYear,
                vehicleColor: record.vehicleColor,
                passengerCapacity: record.passengerCapacity,
                preferredRoute: record.preferredRoute,
                experienceYears: record.experienceYears,
                remarks: record.remarks,
            },
        });
    }

    event(record: ApplicationEventRecord): ApplicationEventDto {
        return toDto(ApplicationEventDto, {
            id: record.id,
            type: record.type,
            message: record.message,
            actorName: record.actor?.fullName ?? null,
            actorRole: record.actor?.role ?? null,
            createdAt: iso(record.createdAt),
        });
    }

    targetLabel(targetType: 'field' | 'document', target: string): string {
        if (targetType === 'document') {
            return DOCUMENT_LABELS[target as DocumentType] ?? target;
        }
        return CORRECTABLE_FIELDS[target as CorrectableField] ?? target;
    }
}
