const escapeXml = (value: string) =>
    value.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

export function sampleDocumentSvg(title: string, lines: string[]): Buffer {
    const rows = lines
        .map(
            (line, index) =>
                `<text x="48" y="${200 + index * 44}" font-size="26" fill="#14171C">${escapeXml(line)}</text>`,
        )
        .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="640" viewBox="0 0 1000 640">
<rect width="1000" height="640" rx="28" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="4"/>
<rect width="1000" height="110" rx="28" fill="#FDC305"/>
<rect y="70" width="1000" height="40" fill="#FDC305"/>
<text x="48" y="72" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#14171C">${escapeXml(title)}</text>
<g font-family="Arial, sans-serif">${rows}</g>
<text x="500" y="590" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#CF1B22">SAMPLE DOCUMENT · NOT VALID FOR ANY OFFICIAL USE</text>
</svg>`;
    return Buffer.from(svg, 'utf8');
}

export function samplePortraitSvg(initials: string): Buffer {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<rect width="600" height="600" fill="#FEF6D8"/>
<circle cx="300" cy="235" r="120" fill="#FDC305"/>
<rect x="120" y="390" width="360" height="210" rx="180" fill="#FDC305"/>
<text x="300" y="262" text-anchor="middle" font-family="Arial, sans-serif" font-size="88" font-weight="700" fill="#14171C">${escapeXml(initials)}</text>
</svg>`;
    return Buffer.from(svg, 'utf8');
}

export function sampleDocumentPdf(title: string, lines: string[]): Buffer {
    const escapePdf = (value: string) => value.replace(/[\\()]/g, '\\$&');
    const text = [
        'BT /F1 20 Tf 56 760 Td',
        `(${escapePdf(title)}) Tj`,
        '/F1 12 Tf',
        ...lines.flatMap((line) => ['0 -26 Td', `(${escapePdf(line)}) Tj`]),
        '0 -52 Td',
        '(SAMPLE DOCUMENT - NOT VALID FOR ANY OFFICIAL USE) Tj',
        'ET',
    ].join('\n');

    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        `<< /Length ${Buffer.byteLength(text, 'latin1')} >>\nstream\n${text}\nendstream`,
    ];

    let body = '%PDF-1.4\n';
    const offsets: number[] = [];
    objects.forEach((object, index) => {
        offsets.push(Buffer.byteLength(body, 'latin1'));
        body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = Buffer.byteLength(body, 'latin1');
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    body += offsets
        .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
        .join('');
    body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return Buffer.from(body, 'latin1');
}
