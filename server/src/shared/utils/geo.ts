import type { LatLng } from '../types/lat-lng';

const EARTH_RADIUS_METERS = 6_371_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceMeters(a: LatLng, b: LatLng): number {
    const dLat = toRadians(b.lat - a.lat);
    const dLng = toRadians(b.lng - a.lng);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(a.lat)) *
            Math.cos(toRadians(b.lat)) *
            Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function toLineStringGeoJson(points: LatLng[]): string {
    return JSON.stringify({
        type: 'LineString',
        coordinates: points.map(({ lat, lng }) => [lng, lat]),
    });
}

export function parseLineStringGeoJson(geojson: string | null): LatLng[] {
    if (!geojson) return [];
    const parsed = JSON.parse(geojson) as {
        type: string;
        coordinates: [number, number][];
    };
    if (parsed.type !== 'LineString') return [];
    return parsed.coordinates.map(([lng, lat]) => ({ lat, lng }));
}
