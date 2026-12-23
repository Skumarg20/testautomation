/**
 * Minimal text PDF writer (no npm package): one A4 page, Helvetica, one text line per entry.
 * Used by TC_CPUR_096 to make its own test supplier invoice (no real supplier data).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as osm from 'node:os';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/** The PDF bytes of `lines` (top to bottom, 11 pt, 16 pt apart). */
export function pdfBuffer(lines: string[]): Buffer {
  const body = ['BT', '/F1 11 Tf', '50 800 Td', '16 TL', ...lines.map((l, i) => `${i ? 'T* ' : ''}(${esc(l)}) Tj`), 'ET'].join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(body, 'latin1')} >>\nstream\n${body}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

/** Writes the PDF to a new temp folder and returns its path. */
export function writePdf(baseName: string, lines: string[]): string {
  const dir = fs.mkdtempSync(path.join(osm.tmpdir(), 'qa-pdf-'));
  const file = path.join(dir, baseName.endsWith('.pdf') ? baseName : `${baseName}.pdf`);
  fs.writeFileSync(file, pdfBuffer(lines));
  return file;
}
