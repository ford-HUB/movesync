import type {
    DocumentStatus,
    DocumentType,
    DriverApplication,
} from '../../../infrastructures/prisma/generated/client';
import {
    ApplicationRulesService,
    MANUAL_CHECK_KEYS,
    REQUIRED_DOCUMENTS,
    ReviewSnapshot,
} from './application-rules-service';

const NOW = new Date('2026-11-21T04:00:00.000Z');

const application = {
    id: 'a3c5e7f9-0000-4000-8000-000000000001',
    number: 1,
    driverId: 'd1',
    status: 'under_review',
    address: 'Pusok, Lapu-Lapu City, Cebu',
    licenseNumber: 'G02-12-345678',
    licenseType: 'professional',
    licenseExpiry: new Date('2029-03-15T00:00:00.000Z'),
    vehicleType: 'jeepney',
    plateNumber: 'GAB 1234',
    vehicleMake: 'Isuzu',
    vehicleModel: 'NPR',
    vehicleYear: 2019,
    vehicleColor: 'Yellow',
    passengerCapacity: 24,
    preferredRoute: 'Opao – Mandaue',
    experienceYears: 5,
    remarks: null,
    submittedAt: NOW,
    reviewStartedAt: NOW,
    decidedAt: null,
    decidedById: null,
    decisionReason: null,
    createdAt: NOW,
    updatedAt: NOW,
} satisfies DriverApplication;

function snapshot(overrides: Partial<ReviewSnapshot> = {}): ReviewSnapshot {
    return {
        application,
        driver: {
            fullName: 'Juan Dela Cruz',
            email: null,
            phone: '+639171000001',
            birthDate: new Date('1995-03-15T00:00:00.000Z'),
        },
        documents: REQUIRED_DOCUMENTS.map((type) => ({
            type,
            status: 'verified',
        })),
        checks: MANUAL_CHECK_KEYS.map((key) => ({ key, checked: true })),
        ...overrides,
    };
}

describe('ApplicationRulesService', () => {
    const rules = new ApplicationRulesService();

    it('uses the Manila calendar day', () => {
        expect(rules.today(new Date('2026-11-20T16:30:00.000Z'))).toBe(
            '2026-11-21',
        );
    });

    it('allows approval when every requirement is met', () => {
        expect(rules.approvalReadiness(snapshot(), NOW)).toEqual({
            canApprove: true,
            blockers: [],
        });
    });

    it('blocks approval while a mandatory document is unverified', () => {
        const documents = REQUIRED_DOCUMENTS.map((type) => ({
            type,
            status:
                type === 'nbi_clearance'
                    ? ('pending_verification' as const)
                    : ('verified' as const),
        }));
        const result = rules.approvalReadiness(snapshot({ documents }), NOW);
        expect(result.canApprove).toBe(false);
        expect(result.blockers).toContain('NBI clearance is not verified');
    });

    it('blocks approval when a mandatory document is missing', () => {
        const documents = REQUIRED_DOCUMENTS.filter(
            (type) => type !== 'insurance',
        ).map((type) => ({ type, status: 'verified' as const }));
        const result = rules.approvalReadiness(snapshot({ documents }), NOW);
        expect(result.blockers).toEqual(
            expect.arrayContaining([
                'Insurance is missing',
                'Checklist: Required supporting documents are available',
            ]),
        );
    });

    it('blocks approval for an expired license', () => {
        const expired = snapshot({
            application: {
                ...application,
                licenseExpiry: new Date('2026-11-20T00:00:00.000Z'),
            },
        });
        const item = rules
            .evaluateChecklist(expired, NOW)
            .find((entry) => entry.key === 'license_not_expired');
        expect(item?.passed).toBe(false);
        expect(rules.approvalReadiness(expired, NOW).canApprove).toBe(false);
    });

    it('blocks approval until every manual check is confirmed', () => {
        const checks = MANUAL_CHECK_KEYS.map((key) => ({
            key,
            checked: key !== 'plate_matches_documents',
        }));
        const result = rules.approvalReadiness(snapshot({ checks }), NOW);
        expect(result.blockers).toEqual([
            'Checklist: Plate number matches supporting documents',
        ]);
    });

    it.each(['approved', 'rejected', 'correction_requested'] as const)(
        'blocks approval when the application is %s',
        (status) => {
            const result = rules.approvalReadiness(
                snapshot({ application: { ...application, status } }),
                NOW,
            );
            expect(result.canApprove).toBe(false);
        },
    );

    it('treats only checklist items without data rules as manual', () => {
        expect(rules.isManualCheck('license_readable')).toBe(true);
        expect(rules.isManualCheck('license_not_expired')).toBe(false);
        expect(rules.isManualCheck('unknown')).toBe(false);
    });

    it('marks license submission from the uploaded front and back', () => {
        const documents: { type: DocumentType; status: DocumentStatus }[] = [
            { type: 'drivers_license_front', status: 'pending_verification' },
        ];
        const item = rules
            .evaluateChecklist(snapshot({ documents }), NOW)
            .find((entry) => entry.key === 'license_submitted');
        expect(item?.passed).toBe(false);
    });
});
