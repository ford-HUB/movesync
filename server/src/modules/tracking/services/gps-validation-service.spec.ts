import { ConfigService } from '@nestjs/config';
import { GpsValidationService } from './gps-validation-service';

describe('GpsValidationService', () => {
    const now = new Date('2026-11-22T08:00:00Z');
    const service = new GpsValidationService({
        get: () => undefined,
    } as unknown as ConfigService);
    const fix = (
        overrides: Partial<{
            lat: number;
            lng: number;
            accuracy: number;
            recordedAt: Date;
        }> = {},
    ) => ({
        lat: 10.3157,
        lng: 123.8854,
        accuracy: 10,
        recordedAt: new Date(now.getTime() - 5_000),
        ...overrides,
    });

    it('accepts a fresh, accurate fix inside Metro Cebu', () => {
        expect(service.validate(fix(), null, 'live', now)).toBeNull();
    });

    it('rejects points outside the service area', () => {
        expect(
            service.validate(
                fix({ lat: 14.5995, lng: 120.9842 }),
                null,
                'live',
                now,
            ),
        ).toBe('outside_service_area');
    });

    it('rejects low-accuracy fixes', () => {
        expect(
            service.validate(fix({ accuracy: 250 }), null, 'live', now),
        ).toBe('low_accuracy');
    });

    it('rejects timestamps from the future and stale live points', () => {
        expect(
            service.validate(
                fix({ recordedAt: new Date(now.getTime() + 120_000) }),
                null,
                'live',
                now,
            ),
        ).toBe('future_timestamp');
        expect(
            service.validate(
                fix({ recordedAt: new Date(now.getTime() - 20 * 60_000) }),
                null,
                'live',
                now,
            ),
        ).toBe('too_old');
    });

    it('accepts older points in batch mode after a reconnect', () => {
        expect(
            service.validate(
                fix({ recordedAt: new Date(now.getTime() - 20 * 60_000) }),
                null,
                'batch',
                now,
            ),
        ).toBeNull();
    });

    it('rejects out-of-order points and impossible jumps', () => {
        const previous = {
            lat: 10.3157,
            lng: 123.8854,
            recordedAt: new Date(now.getTime() - 10_000),
        };
        expect(
            service.validate(
                fix({ recordedAt: new Date(now.getTime() - 20_000) }),
                previous,
                'live',
                now,
            ),
        ).toBe('out_of_order');
        expect(
            service.validate(fix({ lat: 10.3657 }), previous, 'live', now),
        ).toBe('impossible_speed');
    });

    it('uses SERVICE_AREA_BBOX when it is set', () => {
        const custom = new GpsValidationService({
            get: () => '14.4,120.9,14.8,121.2',
        } as unknown as ConfigService);
        expect(
            custom.validate(
                fix({ lat: 14.5995, lng: 120.9842 }),
                null,
                'live',
                now,
            ),
        ).toBeNull();
        expect(custom.validate(fix(), null, 'live', now)).toBe(
            'outside_service_area',
        );
    });
});
