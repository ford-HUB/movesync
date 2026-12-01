const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
    bytes.every((byte, index) => buffer[offset + index] === byte);

const ascii = (value: string) => [...value].map((char) => char.charCodeAt(0));

export function sniffFileType(
    buffer: Buffer,
): { mimeType: string; extension: string } | null {
    if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
        return { mimeType: 'image/jpeg', extension: 'jpg' };
    }
    if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
        return { mimeType: 'image/png', extension: 'png' };
    }
    if (
        startsWith(buffer, ascii('RIFF')) &&
        startsWith(buffer, ascii('WEBP'), 8)
    ) {
        return { mimeType: 'image/webp', extension: 'webp' };
    }
    if (startsWith(buffer, ascii('%PDF-'))) {
        return { mimeType: 'application/pdf', extension: 'pdf' };
    }
    return null;
}
