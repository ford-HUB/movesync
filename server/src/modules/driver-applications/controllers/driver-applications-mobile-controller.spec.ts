import { ExecutionContext, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { AuthenticatedRequest } from '../../../shared/types/authenticated-request';
import { configureApp } from '../../../shared/utils/configure-app';
import { DriverApplicationsMobileService } from '../services/driver-applications-mobile-service';
import { DriverApplicationsMobileController } from './driver-applications-mobile-controller';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

const signedInDriver = {
    canActivate: (context: ExecutionContext) => {
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
        req.user = {
            id: 'driver-1',
            role: 'driver',
        } as AuthenticatedRequest['user'];
        return true;
    },
};

const FIELDS = {
    address: '  Pusok,   Lapu-Lapu City ',
    licenseNumber: 'g02-12-345678',
    licenseType: 'professional',
    licenseExpiry: '2029-03-15',
    vehicleType: 'modern_jeepney',
    plateNumber: 'gab1234',
    vehicleMake: 'Isuzu',
    vehicleModel: 'NPR',
    passengerCapacity: '24',
};

describe('DriverApplicationsMobileController (HTTP)', () => {
    let app: INestApplication<App>;
    const service = {
        mine: jest.fn().mockResolvedValue({ application: null }),
        submit: jest.fn().mockResolvedValue({ application: null }),
        resubmit: jest.fn().mockResolvedValue({ application: null }),
    };

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            controllers: [DriverApplicationsMobileController],
            providers: [
                { provide: DriverApplicationsMobileService, useValue: service },
                { provide: APP_GUARD, useValue: signedInDriver },
            ],
        }).compile();
        app = moduleRef.createNestApplication();
        configureApp(app);
        await app.init();
    });

    afterAll(() => app.close());
    beforeEach(() => jest.clearAllMocks());

    const submit = () => {
        const req = request(app.getHttpServer()).post(
            '/api/v1/drivers/me/application',
        );
        for (const [key, value] of Object.entries(FIELDS))
            req.field(key, value);
        return req;
    };

    it('serves the status under /api/v1/drivers/me/application', async () => {
        const res = await request(app.getHttpServer()).get(
            '/api/v1/drivers/me/application',
        );
        expect(res.status).toBe(200);
        expect(res.body).toEqual(
            expect.objectContaining({ ok: true, data: { application: null } }),
        );
    });

    it('parses multipart fields and files into the DTO and file map', async () => {
        const res = await submit()
            .attach('drivers_license_front', JPEG, 'front.jpg')
            .attach('or_cr', JPEG, 'or-cr.jpg');

        expect(res.status).toBe(201);
        const [, dto, files] = service.submit.mock.calls[0] as [
            unknown,
            Record<string, unknown>,
            Record<string, { buffer: Buffer; originalname: string }[]>,
        ];
        expect(dto).toEqual(
            expect.objectContaining({
                address: 'Pusok, Lapu-Lapu City',
                licenseNumber: 'G02-12-345678',
                plateNumber: 'GAB 1234',
                vehicleType: 'modern_jeepney',
                passengerCapacity: 24,
            }),
        );
        expect(Object.keys(files).sort()).toEqual([
            'drivers_license_front',
            'or_cr',
        ]);
        expect(files.or_cr[0].buffer.equals(JPEG)).toBe(true);
    });

    it('returns field errors for invalid multipart values', async () => {
        const res = await submit()
            .field('passengerCapacity', '200')
            .field('unknownField', 'x');

        expect(res.status).toBe(400);
        const body = res.body as {
            ok: boolean;
            errors: { path: string }[];
        };
        expect(body.ok).toBe(false);
        const paths = body.errors.map((e) => e.path);
        expect(paths).toEqual(
            expect.arrayContaining(['passengerCapacity', 'unknownField']),
        );
        expect(service.submit).not.toHaveBeenCalled();
    });

    it('rejects file fields that are not document types', async () => {
        const res = await submit().attach('selfie', JPEG, 'selfie.jpg');
        expect(res.status).toBe(400);
        expect(service.submit).not.toHaveBeenCalled();
    });

    it('accepts a resubmission with only the corrected values', async () => {
        const res = await request(app.getHttpServer())
            .put('/api/v1/drivers/me/application')
            .field('plateNumber', 'gad 1357')
            .attach('or_cr', JPEG, 'or-cr.jpg');

        expect(res.status).toBe(200);
        const [, dto] = service.resubmit.mock.calls[0] as [
            unknown,
            Record<string, unknown>,
        ];
        expect(dto).toEqual({ plateNumber: 'GAD 1357' });
    });
});
