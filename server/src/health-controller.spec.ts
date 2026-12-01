import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health-controller';
import { HEALTH_STATUS } from './shared/constants/health-status';

describe('HealthController', () => {
    let controller: HealthController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [HealthController],
        }).compile();

        controller = module.get(HealthController);
    });

    it('reports ok with uptime and an ISO timestamp', () => {
        const result = controller.check();

        expect(result.status).toBe(HEALTH_STATUS.OK.status);
        expect(result.uptimeSeconds).toBeGreaterThanOrEqual(0);
        expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });
});
