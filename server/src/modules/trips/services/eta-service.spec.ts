import { EtaService } from './eta-service';

describe('EtaService', () => {
    const eta = new EtaService();
    const stops = [
        {
            id: 's0',
            sequence: 0,
            name: 'Opao Terminal',
            distanceAlongMeters: 0,
        },
        {
            id: 's1',
            sequence: 1,
            name: 'Mandaue Market',
            distanceAlongMeters: 1200,
        },
        {
            id: 's2',
            sequence: 2,
            name: 'Mandaue Terminal',
            distanceAlongMeters: 3000,
        },
    ];

    it('lists only the stops ahead of the vehicle with ETAs from its speed', () => {
        expect(eta.upcomingStops(stops, 600, 5)).toEqual([
            {
                stopId: 's1',
                sequence: 1,
                name: 'Mandaue Market',
                distanceMeters: 600,
                etaSeconds: 120,
            },
            {
                stopId: 's2',
                sequence: 2,
                name: 'Mandaue Terminal',
                distanceMeters: 2400,
                etaSeconds: 480,
            },
        ]);
    });

    it('treats a stop the vehicle is at as passed', () => {
        expect(eta.nextStopSequence(stops, 1190)).toBe(2);
        expect(eta.nextStopSequence(stops, null)).toBeNull();
    });

    it('falls back to a per-type speed and clamps very slow traffic', () => {
        expect(eta.effectiveSpeed(null, 'bus')).toBeCloseTo(4.7);
        expect(eta.effectiveSpeed(0.2, 'jeepney')).toBe(1.5);
    });

    it('smooths speed samples', () => {
        expect(eta.smoothSpeed(null, 6)).toBe(6);
        expect(eta.smoothSpeed(4, 8)).toBeCloseTo(5.2);
    });
});
