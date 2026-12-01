import { MAX_PLY_BYTES, MAX_PLY_FACES, readPlyHeader } from './ply-header';

const ply = (header: string[], body = '') =>
    Buffer.from(['ply', ...header, 'end_header', body].join('\n'), 'latin1');

describe('readPlyHeader', () => {
    it('accepts a binary mesh and reports its counts', () => {
        const result = readPlyHeader(
            ply([
                'format binary_little_endian 1.0',
                'comment made with Polycam',
                'element vertex 8',
                'property float x',
                'property float y',
                'property float z',
                'property uchar red',
                'element face 12',
                'property list uchar int vertex_indices',
            ]),
        );
        expect(result).toEqual({
            ok: true,
            header: {
                format: 'binary_little_endian',
                vertexCount: 8,
                faceCount: 12,
            },
        });
    });

    it('accepts CRLF line endings', () => {
        const buffer = Buffer.from(
            'ply\r\nformat ascii 1.0\r\nelement vertex 3\r\nproperty float x\r\nelement face 1\r\nproperty list uchar int vertex_indices\r\nend_header\r\n',
            'latin1',
        );
        expect(readPlyHeader(buffer).ok).toBe(true);
    });

    it('rejects a point cloud with no faces', () => {
        expect(
            readPlyHeader(
                ply([
                    'format binary_little_endian 1.0',
                    'element vertex 120000',
                    'property float x',
                    'property float f_dc_0',
                ]),
            ),
        ).toEqual({ ok: false, reason: 'no_faces' });
    });

    it('rejects a face element without an index list', () => {
        expect(
            readPlyHeader(
                ply([
                    'format ascii 1.0',
                    'element vertex 3',
                    'property float x',
                    'element face 1',
                    'property float area',
                ]),
            ),
        ).toEqual({ ok: false, reason: 'no_faces' });
    });

    it('rejects models above the face limit', () => {
        expect(
            readPlyHeader(
                ply([
                    'format ascii 1.0',
                    'element vertex 3',
                    'property float x',
                    `element face ${MAX_PLY_FACES + 1}`,
                    'property list uchar int vertex_indices',
                ]),
            ),
        ).toEqual({ ok: false, reason: 'too_many_faces' });
    });

    it('rejects files over the size limit', () => {
        const big = Buffer.concat([
            ply(['format ascii 1.0', 'element vertex 1']),
            Buffer.alloc(MAX_PLY_BYTES),
        ]);
        expect(readPlyHeader(big)).toEqual({ ok: false, reason: 'too_big' });
    });

    it('rejects files that are not PLY', () => {
        expect(readPlyHeader(Buffer.from('%PDF-1.7')).ok).toBe(false);
        expect(
            readPlyHeader(ply(['format nonsense 1.0', 'element vertex 3'])),
        ).toEqual({ ok: false, reason: 'not_ply' });
    });
});
