import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app-module';
import { configureApp } from './../src/shared/utils/configure-app';

describe('App (e2e)', () => {
    let app: INestApplication<App>;

    beforeEach(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        configureApp(app);
        await app.init();
    });

    it('GET /api/v1/health returns the success envelope', async () => {
        const res = await request(app.getHttpServer())
            .get('/api/v1/health')
            .expect(200);

        expect(res.body).toMatchObject({
            ok: true,
            message: 'Server is healthy',
            data: { status: 'ok' },
        });
    });

    it('unknown routes return the error envelope', async () => {
        const res = await request(app.getHttpServer())
            .get('/api/v1/does-not-exist')
            .expect(404);

        expect(res.body).toEqual({
            ok: false,
            message: 'Cannot GET /api/v1/does-not-exist',
        });
    });

    afterEach(async () => {
        await app.close();
    });
});
