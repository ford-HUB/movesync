import { runSeeder } from './seed-context';
import { SEED_ROUTES, SEED_STOPS, SeedStop } from './route-seed-data';

const STOP_SNAP_METERS = 60;
const EARTH_RADIUS_METERS = 6_371_000;

type Point = { lat: number; lng: number };

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function toLocalMeters(origin: Point, point: Point) {
    return {
        x:
            toRadians(point.lng - origin.lng) *
            EARTH_RADIUS_METERS *
            Math.cos(toRadians(origin.lat)),
        y: toRadians(point.lat - origin.lat) * EARTH_RADIUS_METERS,
    };
}

function project(path: Point[], stop: Point) {
    let best = { offset: Number.POSITIVE_INFINITY, along: 0 };
    let walked = 0;
    for (let i = 0; i < path.length - 1; i += 1) {
        const a = toLocalMeters(stop, path[i]);
        const b = toLocalMeters(stop, path[i + 1]);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        const t =
            length === 0
                ? 0
                : Math.max(
                      0,
                      Math.min(1, -(a.x * dx + a.y * dy) / length ** 2),
                  );
        const offset = Math.hypot(a.x + t * dx, a.y + t * dy);
        if (offset < best.offset) best = { offset, along: walked + t * length };
        walked += length;
    }
    return best;
}

function stopsFor(
    path: Point[],
    origin: string,
    destination: string,
): SeedStop[] {
    const snapped = SEED_STOPS.map((stop) => ({ stop, ...project(path, stop) }))
        .filter((candidate) => candidate.offset <= STOP_SNAP_METERS)
        .sort((a, b) => a.along - b.along)
        .map((candidate) => candidate.stop);
    const first = path[0];
    const last = path[path.length - 1];
    return [
        { name: origin, ...first },
        ...snapped.filter(
            (stop) => stop.name !== origin && stop.name !== destination,
        ),
        { name: destination, ...last },
    ];
}

void runSeeder('seed:routes', async (prisma) => {
    for (const seed of SEED_ROUTES) {
        const route = await prisma.route.upsert({
            where: { code_name: { code: seed.code, name: seed.name } },
            create: {
                code: seed.code,
                name: seed.name,
                vehicleType: seed.vehicleType,
                origin: seed.origin,
                destination: seed.destination,
                direction: seed.direction,
            },
            update: {
                vehicleType: seed.vehicleType,
                origin: seed.origin,
                destination: seed.destination,
                direction: seed.direction,
            },
        });

        const geojson = JSON.stringify({
            type: 'LineString',
            coordinates: seed.path.map(({ lat, lng }) => [lng, lat]),
        });
        await prisma.$executeRaw`
            UPDATE routes
            SET path = ST_SetSRID(ST_GeomFromGeoJSON(${geojson}), 4326),
                distance_meters = ST_Length(ST_SetSRID(ST_GeomFromGeoJSON(${geojson}), 4326)::geography),
                updated_at = now()
            WHERE id = ${route.id}::uuid`;

        const stops = stopsFor(seed.path, seed.origin, seed.destination);
        await prisma.$transaction([
            prisma.routeStop.deleteMany({ where: { routeId: route.id } }),
            prisma.routeStop.createMany({
                data: stops.map((stop, sequence) => ({
                    routeId: route.id,
                    sequence,
                    name: stop.name,
                    lat: stop.lat,
                    lng: stop.lng,
                })),
            }),
        ]);
        await prisma.$executeRaw`
            UPDATE route_stops AS s
            SET distance_along_meters =
                ST_LineLocatePoint(r.path, ST_SetSRID(ST_MakePoint(s.lng, s.lat), 4326))
                * ST_Length(r.path::geography)
            FROM routes AS r
            WHERE r.id = s.route_id AND r.id = ${route.id}::uuid`;

        console.log(
            `[seed:routes] ${seed.code} ${seed.name}: ${stops.length} stops`,
        );
    }
});
