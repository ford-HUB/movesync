import { Controller, Get } from '@nestjs/common';
import {
    HEALTH_STATUS,
    HealthStatusValue,
} from './shared/constants/health-status';
import { HttpResponse } from './shared/decorators/http-response-decorator';
import { Public } from './shared/decorators/public-decorator';

export interface HealthStatus {
    status: HealthStatusValue;
    uptimeSeconds: number;
    timestamp: string;
}

@Public()
@Controller('health')
export class HealthController {
    @Get()
    @HttpResponse(HEALTH_STATUS.OK.response, 'Server is healthy')
    check(): HealthStatus {
        return {
            status: HEALTH_STATUS.OK.status,
            uptimeSeconds: Math.floor(process.uptime()),
            timestamp: new Date().toISOString(),
        };
    }
}
