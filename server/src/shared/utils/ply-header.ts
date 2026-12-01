export const MAX_PLY_FACES = 50_000;
export const MAX_PLY_BYTES = 5 * 1024 * 1024;
export const PLY_MIME_TYPE = 'application/octet-stream';

export const PLY_PROBLEMS = {
    not_ply: 'The 3D model must be a .ply file',
    no_faces:
        'This .ply has no surfaces (it is a point cloud or splat). Export it from your scan app as a mesh',
    too_many_faces: `This 3D model is too detailed. Export it with at most ${MAX_PLY_FACES.toLocaleString('en-US')} faces`,
    too_big: 'The 3D model must be 5 MB or smaller',
} as const;

const MAX_HEADER_BYTES = 64 * 1024;
const FORMATS = ['ascii', 'binary_little_endian', 'binary_big_endian'] as const;

export type PlyFormat = (typeof FORMATS)[number];

export interface PlyHeader {
    format: PlyFormat;
    vertexCount: number;
    faceCount: number;
}

export type PlyCheck =
    | { ok: true; header: PlyHeader }
    | { ok: false; reason: keyof typeof PLY_PROBLEMS };

export function isPly(buffer: Buffer): boolean {
    return (
        buffer.subarray(0, 4).toString('latin1').replace('\r', '\n') === 'ply\n'
    );
}

export function readPlyHeader(buffer: Buffer): PlyCheck {
    if (!isPly(buffer)) return { ok: false, reason: 'not_ply' };
    if (buffer.length > MAX_PLY_BYTES) return { ok: false, reason: 'too_big' };

    const head = buffer.subarray(0, MAX_HEADER_BYTES).toString('latin1');
    const end = head.indexOf('end_header');
    if (end === -1) return { ok: false, reason: 'not_ply' };

    const lines = head
        .slice(0, end)
        .split(/\r?\n/)
        .map((line) => line.trim().split(/\s+/));

    let format: PlyFormat | null = null;
    const counts = new Map<string, number>();
    let current: string | null = null;
    let faceHasIndexList = false;

    for (const [keyword, ...rest] of lines) {
        if (keyword === 'format') {
            format = FORMATS.find((f) => f === rest[0]) ?? null;
        } else if (keyword === 'element') {
            current = rest[0] ?? null;
            const count = Number(rest[1]);
            if (current && Number.isInteger(count) && count >= 0) {
                counts.set(current, count);
            }
        } else if (
            keyword === 'property' &&
            current === 'face' &&
            rest[0] === 'list'
        ) {
            faceHasIndexList = true;
        }
    }

    const vertexCount = counts.get('vertex') ?? 0;
    const faceCount = counts.get('face') ?? 0;
    if (!format || vertexCount === 0) return { ok: false, reason: 'not_ply' };
    if (faceCount === 0 || !faceHasIndexList) {
        return { ok: false, reason: 'no_faces' };
    }
    if (faceCount > MAX_PLY_FACES) {
        return { ok: false, reason: 'too_many_faces' };
    }
    return { ok: true, header: { format, vertexCount, faceCount } };
}
