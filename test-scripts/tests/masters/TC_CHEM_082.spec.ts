// TC_CHEM_082: Doctor and patient Excel template download   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (Chemist trade, business type 5). Precondition 'Doctor Master' and 'Patient Master' = Yes is only
// read (app.assertSetting), never changed.
// Test data: none is created. The two downloaded files are kept in the test's output folder.
// Screens: Doctor list /chemist/doctor and Patient list /chemist/patient (masters/TC_CHEM_083, live 11-Dec-2026).
// Data notes: the label of the template download button is UNVERIFIED (sheet refs): a button / link whose text or title
// says 'Template' is clicked. TODO live: the real button.
// Header order expected (sheet, from ImportDoctor.cs): Code, Mobile No., Registration No, Name*, Hospital Name,
// Commision %, Location Code, Address, Pin No. The file is read here (a small .xlsx reader below: zip + sheet1 row 1).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const TEMPLATE_BTN = 'xpath=(//*[self::button or self::a][contains(translate(normalize-space(.),"TEMPLATE","template"),"template") '
  + 'or contains(translate(@title,"TEMPLATE","template"),"template") or contains(translate(@ngbtooltip,"TEMPLATE","template"),"template")])[1]';
const DOCTOR_HEADERS = ['Code', 'Mobile No.', 'Registration No', 'Name*', 'Hospital Name', 'Commision %', 'Location Code', 'Address', 'Pin No.'];

/** The files of a zip (an .xlsx is one): name -> bytes (stored or deflated entries). */
function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip file (no end of central directory)');
  let p = buf.readUInt32LE(end + 16);
  const n = buf.readUInt16LE(end + 10);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extra = buf.readUInt16LE(p + 30);
    const comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out.set(name, method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data));
    p += 46 + nameLen + extra + comment;
  }
  return out;
}

/** Row 1 of the first sheet of an .xlsx: the cell texts, left to right. */
function firstRow(file: string): string[] {
  const z = unzip(fs.readFileSync(file));
  const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const shared = [...String(z.get('xl/sharedStrings.xml') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const sheetName = [...z.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const sheet = String(z.get(sheetName) ?? '');
  const row = /<row[^>]*>([\s\S]*?)<\/row>/.exec(sheet);
  if (!row) return [];
  return [...row[1].matchAll(/<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map((c) => {
    const attrs = c[1];
    const body = c[2] ?? '';
    if (/t="s"/.test(attrs)) return shared[Number((/<v>([\s\S]*?)<\/v>/.exec(body) ?? [])[1])] ?? '';
    const inline = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body);
    if (inline) return unxml(inline[1]);
    return unxml((/<v>([\s\S]*?)<\/v>/.exec(body) ?? [])[1] ?? '');
  }).map((t) => t.trim());
}

/** Master list at `url`: the template download button is clicked; returns the saved file's path. */
async function downloadTemplate(app: App, url: string, title: string, what: string): Promise<string> {
  await app.goto(url);
  await app.waitText(title);
  await app.sleep(3);
  await app.download(TEMPLATE_BTN, { note: `${what}: Excel template download` });
  return String(app.vars.download ?? '');
}

test('Doctor and patient Excel template download',
  { tag: ['@TC_CHEM_082', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_082', createsData: false });
  let doctorFile = '';
  let patientFile = '';

  await app.useCompany(CO);
  await app.assertSetting('Doctor Master = Yes', { note: "precondition: 'Doctor Master' = Yes (read only)" });
  await app.assertSetting('Patient Master = Yes', { note: "precondition: 'Patient Master' = Yes (read only)" });
  await os.home(app);

  await test.step('1-2. Open Master > Other Master > Doctor; click the Excel template download (import template) button', async () => {
    doctorFile = await downloadTemplate(app, '/chemist/doctor', 'Doctor', 'Doctor');
  });

  await test.step('3. Open the downloaded file', async () => {
    expect(doctorFile, 'an Excel file is downloaded for the Doctor master').toMatch(/\.xlsx?$/i);
    expect(fs.existsSync(doctorFile), 'the Doctor template file is saved').toBe(true);
    const head = firstRow(doctorFile);
    await app.note(`Doctor template headers: ${head.join(' | ')}`);
    expect(head.slice(0, DOCTOR_HEADERS.length), `Doctor template headers start ${DOCTOR_HEADERS.join(', ')}`).toEqual(DOCTOR_HEADERS);
  });

  await test.step('4-5. Open Master > Other Master > Patient; click the Excel template download button', async () => {
    patientFile = await downloadTemplate(app, '/chemist/patient', 'Patient', 'Patient');
  });

  await test.step('6. Open the downloaded file', async () => {
    expect(patientFile, 'an Excel file is downloaded for the Patient master').toMatch(/\.xlsx?$/i);
    expect(fs.existsSync(patientFile), 'the Patient template file is saved').toBe(true);
    const head = firstRow(patientFile);
    await app.note(`Patient template headers: ${head.join(' | ')}`);
    expect(head.filter(Boolean).length, 'the Patient template has a header row').toBeGreaterThan(0);
  });

  await os.home(app);
});
