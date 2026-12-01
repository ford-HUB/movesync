import {
    BadRequestException,
    ConflictException,
    UnprocessableEntityException,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { VehiclesService } from '../../vehicles/services/vehicles-service';
import {
    DriverApplicationsRepository,
    DriverApplicationsWriter,
} from '../repositories/driver-applications-repository';
import { ApplicationPresenterService } from './application-presenter-service';
import { ApplicationRulesService } from './application-rules-service';
import { DriverApplicationsAdminService } from './driver-applications-admin-service';

const APP_ID = 'a3c5e7f9-0000-4000-8000-000000000001';

const admin = {
    id: '6f1c2c1e-0000-4000-8000-0000000000aa',
    role: 'admin',
    status: 'active',
    fullName: 'MoveSync Administrator',
} as User;

describe('DriverApplicationsAdminService', () => {
    let writer: jest.Mocked<
        Pick<
            DriverApplicationsWriter,
            | 'findDetail'
            | 'transition'
            | 'recordEvents'
            | 'addCorrections'
            | 'markDocumentsForCorrection'
            | 'updateDocument'
        >
    >;
    let approvalReadiness: jest.Mock;
    let createFromApplication: jest.Mock;
    let service: DriverApplicationsAdminService;

    beforeEach(() => {
        writer = {
            findDetail: jest.fn().mockResolvedValue({
                id: APP_ID,
                driverId: 'driver-1',
                documents: [],
            }),
            transition: jest.fn().mockResolvedValue(true),
            recordEvents: jest.fn().mockResolvedValue(undefined),
            addCorrections: jest.fn().mockResolvedValue(undefined),
            markDocumentsForCorrection: jest.fn().mockResolvedValue(undefined),
            updateDocument: jest.fn().mockResolvedValue(undefined),
        };
        const repository = {
            write: jest.fn(
                (
                    _id: string,
                    _actor: string,
                    work: (w: typeof writer) => Promise<unknown>,
                ) => work(writer),
            ),
            findDetail: jest.fn().mockResolvedValue({ id: APP_ID }),
        };
        createFromApplication = jest
            .fn()
            .mockResolvedValue({ id: 'vehicle-1' });
        approvalReadiness = jest
            .fn()
            .mockReturnValue({ canApprove: true, blockers: [] });

        service = new DriverApplicationsAdminService(
            repository as unknown as DriverApplicationsRepository,
            { approvalReadiness } as unknown as ApplicationRulesService,
            {
                snapshot: jest.fn(),
                detail: jest.fn().mockReturnValue({ id: APP_ID }),
                targetLabel: jest.fn((_type, target: string) => target),
            } as unknown as ApplicationPresenterService,
            {} as StorageService,
            { createFromApplication } as unknown as VehiclesService,
            {
                notifyUsers: jest.fn().mockResolvedValue(undefined),
            } as unknown as NotificationsService,
        );
    });

    it('refuses to approve while requirements are unmet', async () => {
        approvalReadiness.mockReturnValue({
            canApprove: false,
            blockers: ['NBI clearance is not verified'],
        });

        await expect(service.approve(APP_ID, {}, admin)).rejects.toBeInstanceOf(
            UnprocessableEntityException,
        );
        expect(writer.transition).not.toHaveBeenCalled();
    });

    it('approves from a reviewable status and records the decision', async () => {
        await service.approve(APP_ID, { note: 'All good' }, admin);

        expect(writer.transition).toHaveBeenCalledWith(
            ['pending_review', 'under_review'],
            expect.objectContaining({
                status: 'approved',
                decidedById: admin.id,
                decisionReason: 'All good',
            }),
        );
        expect(writer.recordEvents).toHaveBeenCalledWith([
            expect.objectContaining({ type: 'approved' }),
        ]);
    });

    it('makes a verified 3D model the new vehicle model on approval', async () => {
        writer.findDetail.mockResolvedValue({
            id: APP_ID,
            driverId: 'driver-1',
            documents: [
                {
                    type: 'vehicle_model',
                    status: 'verified',
                    storageKey: 'driver-applications/app/vehicle_model-1.ply',
                    fileName: 'jeep.ply',
                    sizeBytes: 2048,
                    reviewedById: admin.id,
                },
            ],
        } as never);

        await service.approve(APP_ID, {}, admin);

        expect(createFromApplication).toHaveBeenCalledWith(
            undefined,
            expect.objectContaining({
                modelFile: {
                    storageKey: 'driver-applications/app/vehicle_model-1.ply',
                    fileName: 'jeep.ply',
                    sizeBytes: 2048,
                    reviewedById: admin.id,
                },
            }),
        );
    });

    it('leaves the default model when the 3D model was not verified', async () => {
        writer.findDetail.mockResolvedValue({
            id: APP_ID,
            driverId: 'driver-1',
            documents: [
                {
                    type: 'vehicle_model',
                    status: 'invalid',
                    storageKey: 'k',
                    fileName: 'scan.ply',
                    sizeBytes: 10,
                    reviewedById: admin.id,
                },
            ],
        } as never);

        await service.approve(APP_ID, {}, admin);

        expect(createFromApplication).toHaveBeenCalledWith(
            undefined,
            expect.objectContaining({ modelFile: null }),
        );
    });

    it('reports a conflict when the application already moved on', async () => {
        writer.transition.mockResolvedValue(false);

        await expect(
            service.reject(APP_ID, { reason: 'License is not valid' }, admin),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(writer.recordEvents).not.toHaveBeenCalled();
    });

    it('rejects correction targets that do not exist', async () => {
        await expect(
            service.requestCorrections(
                APP_ID,
                {
                    items: [
                        {
                            targetType: 'document',
                            target: 'passport',
                            reason: 'Upload it again',
                        },
                    ],
                },
                admin,
            ),
        ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('flags corrected documents and records one event', async () => {
        await service.requestCorrections(
            APP_ID,
            {
                items: [
                    {
                        targetType: 'document',
                        target: 'nbi_clearance',
                        reason: 'The photo is blurry',
                    },
                    {
                        targetType: 'field',
                        target: 'plateNumber',
                        reason: 'Does not match the OR/CR',
                    },
                ],
            },
            admin,
        );

        expect(writer.transition).toHaveBeenCalledWith(
            ['pending_review', 'under_review'],
            { status: 'correction_requested' },
        );
        expect(writer.markDocumentsForCorrection).toHaveBeenCalledWith([
            { type: 'nbi_clearance', reason: 'The photo is blurry' },
        ]);
        expect(writer.recordEvents).toHaveBeenCalledTimes(1);
    });

    it('starts the review on the first document decision', async () => {
        writer.findDetail.mockResolvedValue({
            id: APP_ID,
            documents: [{ id: 'doc-1', type: 'or_cr' }],
        } as never);

        await service.updateDocumentStatus(
            APP_ID,
            'doc-1',
            { status: 'verified' },
            admin,
        );

        expect(writer.transition).toHaveBeenNthCalledWith(
            1,
            ['pending_review'],
            expect.objectContaining({ status: 'under_review' }),
        );
        expect(writer.recordEvents).toHaveBeenCalledWith([
            expect.objectContaining({ type: 'review_started' }),
            expect.objectContaining({
                type: 'document_verified',
                message: 'Verified OR/CR',
            }),
        ]);
    });
});
