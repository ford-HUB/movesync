import { Injectable } from '@nestjs/common';
import type {
    ApplicationCheck,
    ApplicationDocument,
    ApplicationStatus,
    DocumentType,
    DriverApplication,
    User,
} from '../../../infrastructures/prisma/generated/client';

export type ChecklistGroup = 'driver' | 'vehicle';
export type ChecklistSource = 'auto' | 'manual';

export interface ReviewSnapshot {
    application: DriverApplication;
    driver: Pick<User, 'fullName' | 'email' | 'phone' | 'birthDate'>;
    documents: Pick<ApplicationDocument, 'type' | 'status'>[];
    checks: Pick<ApplicationCheck, 'key' | 'checked'>[];
}

export interface ChecklistItemResult {
    key: string;
    group: ChecklistGroup;
    label: string;
    source: ChecklistSource;
    passed: boolean;
}

export interface ApprovalReadiness {
    canApprove: boolean;
    blockers: string[];
}

interface ChecklistDefinition {
    key: string;
    group: ChecklistGroup;
    label: string;
    evaluate?: (snapshot: ReviewSnapshot, today: string) => boolean;
}

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
    profile_photo: 'Profile photo',
    drivers_license_front: "Driver's license (front)",
    drivers_license_back: "Driver's license (back)",
    nbi_clearance: 'NBI clearance',
    or_cr: 'OR/CR',
    ltfrb_franchise: 'LTFRB franchise',
    insurance: 'Insurance',
    vehicle_photo: 'Vehicle photo',
    vehicle_model: '3D model of the vehicle',
};

export const DOCUMENT_GROUPS: Record<DocumentType, ChecklistGroup> = {
    profile_photo: 'driver',
    drivers_license_front: 'driver',
    drivers_license_back: 'driver',
    nbi_clearance: 'driver',
    or_cr: 'vehicle',
    ltfrb_franchise: 'vehicle',
    insurance: 'vehicle',
    vehicle_photo: 'vehicle',
    vehicle_model: 'vehicle',
};

export const REQUIRED_DOCUMENTS: readonly DocumentType[] = [
    'drivers_license_front',
    'drivers_license_back',
    'nbi_clearance',
    'or_cr',
    'ltfrb_franchise',
    'insurance',
];

export const SUBMISSION_REQUIRED_DOCUMENTS: readonly DocumentType[] = [
    ...REQUIRED_DOCUMENTS,
    'vehicle_photo',
];

export const CORRECTABLE_FIELDS = {
    fullName: 'Full name',
    phone: 'Phone number',
    birthDate: 'Date of birth',
    address: 'Address',
    licenseNumber: 'License number',
    licenseType: 'License classification',
    licenseExpiry: 'License expiration date',
    vehicleType: 'Vehicle type',
    plateNumber: 'Plate number',
    vehicleMake: 'Vehicle make',
    vehicleModel: 'Vehicle model',
    vehicleYear: 'Vehicle year',
    vehicleColor: 'Vehicle color',
    passengerCapacity: 'Passenger capacity',
} as const;

export type CorrectableField = keyof typeof CORRECTABLE_FIELDS;

export const REVIEWABLE_STATUSES: readonly ApplicationStatus[] = [
    'pending_review',
    'under_review',
];

export const REJECTABLE_STATUSES: readonly ApplicationStatus[] = [
    ...REVIEWABLE_STATUSES,
    'correction_requested',
];

const hasDocuments = (snapshot: ReviewSnapshot, types: DocumentType[]) =>
    types.every((type) => snapshot.documents.some((doc) => doc.type === type));

const isFilled = (value: unknown) =>
    value !== null &&
    value !== undefined &&
    (typeof value !== 'string' || value.trim().length > 0);

const toDateString = (date: Date) => date.toISOString().slice(0, 10);

const requiredOf = (group: ChecklistGroup) =>
    REQUIRED_DOCUMENTS.filter((type) => DOCUMENT_GROUPS[type] === group);

export const CHECKLIST: readonly ChecklistDefinition[] = [
    {
        key: 'driver_information_complete',
        group: 'driver',
        label: 'Driver information is complete',
        evaluate: ({ application, driver }) =>
            [
                driver.fullName,
                driver.phone ?? driver.email,
                driver.birthDate,
                application.address,
                application.licenseNumber,
                application.licenseType,
                application.licenseExpiry,
            ].every(isFilled),
    },
    {
        key: 'identity_consistent',
        group: 'driver',
        label: 'Identity information is consistent',
    },
    {
        key: 'license_submitted',
        group: 'driver',
        label: 'License has been submitted',
        evaluate: (snapshot) =>
            hasDocuments(snapshot, [
                'drivers_license_front',
                'drivers_license_back',
            ]),
    },
    {
        key: 'license_readable',
        group: 'driver',
        label: 'License is readable',
    },
    { key: 'license_valid', group: 'driver', label: 'License is valid' },
    {
        key: 'license_not_expired',
        group: 'driver',
        label: 'License has not expired',
        evaluate: ({ application }, today) =>
            toDateString(application.licenseExpiry) >= today,
    },
    {
        key: 'driver_documents_available',
        group: 'driver',
        label: 'Required driver documents are available',
        evaluate: (snapshot) => hasDocuments(snapshot, requiredOf('driver')),
    },
    {
        key: 'vehicle_information_complete',
        group: 'vehicle',
        label: 'Vehicle information is complete',
        evaluate: ({ application }) =>
            [
                application.vehicleType,
                application.plateNumber,
                application.vehicleMake,
                application.vehicleModel,
                application.passengerCapacity,
            ].every(isFilled),
    },
    {
        key: 'vehicle_specifications_consistent',
        group: 'vehicle',
        label: 'Vehicle specifications are consistent',
    },
    {
        key: 'plate_matches_documents',
        group: 'vehicle',
        label: 'Plate number matches supporting documents',
    },
    {
        key: 'vehicle_type_declared',
        group: 'vehicle',
        label: 'Vehicle type is properly declared',
    },
    {
        key: 'passenger_capacity_verified',
        group: 'vehicle',
        label: 'Passenger capacity is verified',
    },
    {
        key: 'vehicle_registration_submitted',
        group: 'vehicle',
        label: 'Vehicle registration is submitted',
        evaluate: (snapshot) => hasDocuments(snapshot, ['or_cr']),
    },
    {
        key: 'vehicle_registration_valid',
        group: 'vehicle',
        label: 'Vehicle registration is valid',
    },
    {
        key: 'vehicle_documents_available',
        group: 'vehicle',
        label: 'Required supporting documents are available',
        evaluate: (snapshot) => hasDocuments(snapshot, requiredOf('vehicle')),
    },
];

export const MANUAL_CHECK_KEYS: readonly string[] = CHECKLIST.filter(
    (item) => !item.evaluate,
).map((item) => item.key);

@Injectable()
export class ApplicationRulesService {
    today(now: Date = new Date()): string {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
        }).format(now);
    }

    isManualCheck(key: string): boolean {
        return MANUAL_CHECK_KEYS.includes(key);
    }

    evaluateChecklist(
        snapshot: ReviewSnapshot,
        now: Date = new Date(),
    ): ChecklistItemResult[] {
        const today = this.today(now);
        return CHECKLIST.map((item) => ({
            key: item.key,
            group: item.group,
            label: item.label,
            source: item.evaluate ? 'auto' : 'manual',
            passed: item.evaluate
                ? item.evaluate(snapshot, today)
                : snapshot.checks.some(
                      (check) => check.key === item.key && check.checked,
                  ),
        }));
    }

    approvalReadiness(
        snapshot: ReviewSnapshot,
        now: Date = new Date(),
    ): ApprovalReadiness {
        const blockers: string[] = [];

        if (!REVIEWABLE_STATUSES.includes(snapshot.application.status)) {
            blockers.push('Only applications awaiting review can be approved');
        }

        for (const type of REQUIRED_DOCUMENTS) {
            const document = snapshot.documents.find(
                (doc) => doc.type === type,
            );
            if (!document) {
                blockers.push(`${DOCUMENT_LABELS[type]} is missing`);
            } else if (document.status !== 'verified') {
                blockers.push(`${DOCUMENT_LABELS[type]} is not verified`);
            }
        }

        const model = snapshot.documents.find(
            (doc) => doc.type === 'vehicle_model',
        );
        if (model?.status === 'pending_verification') {
            blockers.push(
                `${DOCUMENT_LABELS.vehicle_model} is waiting for review: verify or reject it`,
            );
        }

        for (const item of this.evaluateChecklist(snapshot, now)) {
            if (!item.passed) blockers.push(`Checklist: ${item.label}`);
        }

        return { canApprove: blockers.length === 0, blockers };
    }
}
