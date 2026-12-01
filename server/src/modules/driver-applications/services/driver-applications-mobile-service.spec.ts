import { BadRequestException, ConflictException } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import type { UploadedFile } from '../../../shared/types/uploaded-file';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { UsersService } from '../../users/services/users-service';
import {
    ResubmitDriverApplicationDto,
    SubmitDriverApplicationDto,
} from '../dto/driver-applications-mobile-dto';
import {
    DriverApplicationsRepository,
    DriverApplicationsWriter,
} from '../repositories/driver-applications-repository';
import { ApplicationPresenterService } from './application-presenter-service';
import { ApplicationRulesService } from './application-rules-service';
import {
    DocumentFiles,
    DocumentUploadService,
} from './document-upload-service';
import { DriverApplicationsMobileService } from './driver-applications-mobile-service';

const APP_ID = 'a3c5e7f9-0000-4000-8000-000000000001';

const driver = {
    id: '6f1c2c1e-0000-4000-8000-0000000000dd',
    role: 'driver',
    status: 'active',
    fullName: 'Juan Dela Cruz',
} as User;

const jpeg = (fieldname: string): UploadedFile => ({
    fieldname,
    originalname: `${fieldname}.jpg`,
    mimetype: 'image/jpeg',
    size: 6,
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
});

const pdf = (fieldname: string): UploadedFile => ({
    fieldname,
    originalname: `../../${fieldname}.pdf`,
    mimetype: 'application/pdf',
    size: 8,
    buffer: Buffer.from('%PDF-1.7'),
});

const allDocuments = (): DocumentFiles => ({
    drivers_license_front: [jpeg('drivers_license_front')],
    drivers_license_back: [jpeg('drivers_license_back')],
    nbi_clearance: [pdf('nbi_clearance')],
    or_cr: [jpeg('or_cr')],
    ltfrb_franchise: [jpeg('ltfrb_franchise')],
    insurance: [pdf('insurance')],
    vehicle_photo: [jpeg('vehicle_photo')],
});

const submission = (
    overrides: Partial<SubmitDriverApplicationDto> = {},
): SubmitDriverApplicationDto =>
    Object.assign(new SubmitDriverApplicationDto(), {
        address: 'Pusok, Lapu-Lapu City, Cebu',
        licenseNumber: 'G02-12-345678',
        licenseType: 'professional',
        licenseExpiry: '2029-03-15',
        vehicleType: 'jeepney',
        plateNumber: 'GAB 1234',
        vehicleMake: 'Isuzu',
        vehicleModel: 'NPR',
        passengerCapacity: 24,
        ...overrides,
    });

const correctionRecord = (
    corrections: { targetType: 'field' | 'document'; target: string }[],
) => ({
    id: APP_ID,
    number: 42,
    status: 'correction_requested',
    corrections: corrections.map((c) => ({ ...c, reason: 'Please fix' })),
});

describe('DriverApplicationsMobileService', () => {
    let repository: {
        findLatestForDriver: jest.Mock;
        hasOpenApplication: jest.Mock;
        createSubmission: jest.Mock;
        write: jest.Mock;
    };
    let writer: jest.Mocked<
        Pick<
            DriverApplicationsWriter,
            | 'transition'
            | 'replaceDocuments'
            | 'resolveCorrections'
            | 'recordEvents'
        >
    >;
    let storage: { putObject: jest.Mock; deleteObjects: jest.Mock };
    let notifyAdmins: jest.Mock;
    let updateProfile: jest.Mock;
    let service: DriverApplicationsMobileService;

    beforeEach(() => {
        writer = {
            transition: jest.fn().mockResolvedValue(true),
            replaceDocuments: jest.fn().mockResolvedValue(undefined),
            resolveCorrections: jest.fn().mockResolvedValue(undefined),
            recordEvents: jest.fn().mockResolvedValue(undefined),
        };
        repository = {
            findLatestForDriver: jest.fn().mockResolvedValue({ id: APP_ID }),
            hasOpenApplication: jest.fn().mockResolvedValue(false),
            createSubmission: jest.fn().mockResolvedValue(true),
            write: jest.fn(
                (
                    _id: string,
                    _actor: string,
                    work: (w: typeof writer) => Promise<unknown>,
                ) => work(writer),
            ),
        };
        storage = {
            putObject: jest.fn().mockResolvedValue(undefined),
            deleteObjects: jest.fn().mockResolvedValue(undefined),
        };
        notifyAdmins = jest.fn().mockResolvedValue(undefined);
        updateProfile = jest.fn().mockResolvedValue(driver);

        const rules = new ApplicationRulesService();
        jest.spyOn(rules, 'today').mockReturnValue('2026-11-21');
        const presenter = new ApplicationPresenterService(rules);

        service = new DriverApplicationsMobileService(
            repository as unknown as DriverApplicationsRepository,
            rules,
            {
                driverStatus: jest.fn(() => ({
                    id: APP_ID,
                    reference: 'APP-000042',
                })),
                targetLabel: jest.fn(
                    (targetType: 'field' | 'document', target: string) =>
                        presenter.targetLabel(targetType, target),
                ),
            } as unknown as ApplicationPresenterService,
            new DocumentUploadService(storage as unknown as StorageService),
            { updateProfile } as unknown as UsersService,
            { notifyAdmins } as unknown as NotificationsService,
        );
    });

    describe('submit', () => {
        it('requires every mandatory document', async () => {
            const files = allDocuments();
            delete files.insurance;
            delete files.or_cr;

            const error = await service
                .submit(driver, submission(), files)
                .catch((e: BadRequestException) => e);

            expect(error).toBeInstanceOf(BadRequestException);
            expect((error as BadRequestException).getResponse()).toEqual(
                expect.objectContaining({
                    errors: [
                        { path: 'or_cr', message: 'Upload your OR/CR' },
                        { path: 'insurance', message: 'Upload your Insurance' },
                    ],
                }),
            );
            expect(storage.putObject).not.toHaveBeenCalled();
        });

        it('rejects files that are not images or PDFs, whatever their declared type', async () => {
            const files = allDocuments();
            files.nbi_clearance = [
                {
                    ...pdf('nbi_clearance'),
                    buffer: Buffer.from('<html>not a pdf</html>'),
                },
            ];

            await expect(
                service.submit(driver, submission(), files),
            ).rejects.toBeInstanceOf(BadRequestException);
            expect(storage.putObject).not.toHaveBeenCalled();
        });

        it('rejects an expired license', async () => {
            await expect(
                service.submit(
                    driver,
                    submission({ licenseExpiry: '2026-11-20' }),
                    allDocuments(),
                ),
            ).rejects.toBeInstanceOf(BadRequestException);
        });

        it('refuses a second application while one is open, before uploading', async () => {
            repository.hasOpenApplication.mockResolvedValue(true);

            await expect(
                service.submit(driver, submission(), allDocuments()),
            ).rejects.toBeInstanceOf(ConflictException);
            expect(storage.putObject).not.toHaveBeenCalled();
        });

        it('stores the documents, creates the application and notifies admins', async () => {
            const result = await service.submit(
                driver,
                submission(),
                allDocuments(),
            );

            expect(storage.putObject).toHaveBeenCalledTimes(7);
            const [created] = repository.createSubmission.mock.calls[0] as [
                {
                    id: string;
                    driverId: string;
                    fields: { licenseExpiry: Date };
                    documents: {
                        type: string;
                        storageKey: string;
                        fileName: string;
                        mimeType: string;
                    }[];
                },
            ];
            expect(created.driverId).toBe(driver.id);
            expect(created.fields.licenseExpiry).toEqual(
                new Date('2029-03-15T00:00:00.000Z'),
            );
            const nbi = created.documents.find(
                (d) => d.type === 'nbi_clearance',
            );
            expect(nbi).toEqual(
                expect.objectContaining({
                    mimeType: 'application/pdf',
                    fileName: 'nbi_clearance.pdf',
                }),
            );
            expect(nbi?.storageKey).toMatch(
                new RegExp(
                    `^driver-applications/${created.id}/nbi_clearance-[0-9a-f-]+\\.pdf$`,
                ),
            );
            expect(notifyAdmins).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'application_submitted',
                    applicationId: created.id,
                    body: 'Juan Dela Cruz submitted APP-000042 · Jeepney GAB 1234',
                }),
            );
            expect(result.application?.reference).toBe('APP-000042');
        });

        it('removes the uploads when another submission wins the race', async () => {
            repository.createSubmission.mockResolvedValue(false);

            await expect(
                service.submit(driver, submission(), allDocuments()),
            ).rejects.toBeInstanceOf(ConflictException);
            expect(storage.deleteObjects).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringMatching(/^driver-applications\//),
                ]),
            );
            expect(notifyAdmins).not.toHaveBeenCalled();
        });
    });

    describe('resubmit', () => {
        const dto = (values: Partial<ResubmitDriverApplicationDto>) =>
            Object.assign(new ResubmitDriverApplicationDto(), values);

        it('refuses when no corrections are open', async () => {
            repository.findLatestForDriver.mockResolvedValue({
                id: APP_ID,
                status: 'under_review',
                corrections: [],
            });

            await expect(
                service.resubmit(driver, dto({}), undefined),
            ).rejects.toBeInstanceOf(ConflictException);
        });

        it('requires every requested item and nothing else', async () => {
            repository.findLatestForDriver.mockResolvedValue(
                correctionRecord([
                    { targetType: 'field', target: 'plateNumber' },
                    { targetType: 'document', target: 'or_cr' },
                ]),
            );

            const error = await service
                .resubmit(driver, dto({ address: 'Mandaue City, Cebu' }), {
                    nbi_clearance: [pdf('nbi_clearance')],
                })
                .catch((e: BadRequestException) => e);

            expect((error as BadRequestException).getResponse()).toEqual(
                expect.objectContaining({
                    errors: [
                        {
                            path: 'address',
                            message: "Address wasn't flagged for correction",
                        },
                        {
                            path: 'plateNumber',
                            message: 'Update your plate number',
                        },
                        {
                            path: 'nbi_clearance',
                            message:
                                "NBI clearance wasn't flagged for correction",
                        },
                        { path: 'or_cr', message: 'Upload a new OR/CR' },
                    ],
                }),
            );
            expect(writer.transition).not.toHaveBeenCalled();
            expect(updateProfile).not.toHaveBeenCalled();
        });

        it('applies the corrections, sends it back for review and notifies admins', async () => {
            repository.findLatestForDriver.mockResolvedValue(
                correctionRecord([
                    { targetType: 'field', target: 'fullName' },
                    { targetType: 'field', target: 'licenseExpiry' },
                    { targetType: 'document', target: 'or_cr' },
                ]),
            );

            await service.resubmit(
                driver,
                dto({
                    fullName: 'Juan P. Dela Cruz',
                    licenseExpiry: '2030-01-31',
                }),
                { or_cr: [jpeg('or_cr')] },
            );

            expect(updateProfile).toHaveBeenCalledWith(driver.id, {
                fullName: 'Juan P. Dela Cruz',
            });
            expect(writer.transition).toHaveBeenCalledWith(
                ['correction_requested'],
                {
                    licenseExpiry: new Date('2030-01-31T00:00:00.000Z'),
                    status: 'pending_review',
                    reviewStartedAt: null,
                },
            );
            expect(writer.replaceDocuments).toHaveBeenCalledWith([
                expect.objectContaining({
                    type: 'or_cr',
                    mimeType: 'image/jpeg',
                }),
            ]);
            expect(writer.resolveCorrections).toHaveBeenCalled();
            expect(writer.recordEvents).toHaveBeenCalledWith([
                expect.objectContaining({
                    type: 'resubmitted',
                    message:
                        'Resubmitted corrections: Full name, License expiration date, OR/CR',
                }),
            ]);
            expect(notifyAdmins).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'application_resubmitted',
                    body: 'Juan P. Dela Cruz updated APP-000042: Full name, License expiration date, OR/CR',
                }),
            );
        });

        it('removes the new uploads when an admin changed the application meanwhile', async () => {
            repository.findLatestForDriver.mockResolvedValue(
                correctionRecord([{ targetType: 'document', target: 'or_cr' }]),
            );
            writer.transition.mockResolvedValue(false);

            await expect(
                service.resubmit(driver, dto({}), { or_cr: [jpeg('or_cr')] }),
            ).rejects.toBeInstanceOf(ConflictException);
            expect(storage.deleteObjects).toHaveBeenCalledTimes(1);
            expect(notifyAdmins).not.toHaveBeenCalled();
        });
    });
});
