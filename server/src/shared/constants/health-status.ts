import { HTTP_RESPONSE } from './http-response';

export const HEALTH_STATUS = {
    OK: { status: 'ok', response: HTTP_RESPONSE.OK },
    DEGRADED: { status: 'degraded', response: HTTP_RESPONSE.OK },
    DOWN: { status: 'down', response: HTTP_RESPONSE.SERVICE_UNAVAILABLE },
} as const;

export type HealthStatusValue =
    (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS]['status'];
