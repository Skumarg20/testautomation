// TC_COTH_017: Staff import file larger than 5 MB is refused   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a ~6 MB CSV in the template format (the header row of the template downloaded from
// the same Add Staff window) with ONE valid staff row QA_Staff_Import_COTH_017_<time> (fresh test mobile, Salary 10000);
// the size comes from an extra filler column of that row, so a failing run can create at most this one staff (deleted
// at the end) and not thousands.
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). Limit from Payroll_Technical_Spec_v1.0
// FR-ON-3 (bulk import <= 5 MB). QUESTION: the refusal and its message were not found in code (UNVERIFIED): a message
// naming the size / 5 MB is taken as it.
// Not destructive when it passes.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---- payroll steps (local: there is no payroll helper in lib/). Routes, captions, buttons and messages from
// backend/knowledge/extra/masters_b.yaml (Payroll screens: Staff Attendance & Payroll /payroll/attendance, Approvals & Leave
// /payroll/approvalsleave, Payroll Settings /payroll/settings, Staff page /payroll/staffedit/:linkid) and the sheet; the
// Add Staff form control names (name, mobileNo, designation, payoutType, salary) from codekb AddStaffComponent.
// No payroll screen is recorded in any spec yet: fields are found by control name or caption, buttons by their text.
const LAST = '(//ngb-modal-window)[last()]';
/** The button whose text contains `text` (in the open window when `inWindow`). */
const button = (text: string, inWindow = false) =>
  `xpath=(${inWindow ? LAST : ''}//button[contains(normalize-space(.),"${text}")])[1]`;
/** A row (table or grid) of the page that shows `name`. */
const staffRow = (name: string) => `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])[1]`;
/** Yes / No of the confirmation window. */
const YES = `xpath=(${LAST}//button[normalize-space()="Yes" or @id="btnYes"])[1]`;
const NO = `xpath=(${LAST}//button[normalize-space()="No" or @id="btnNo"])[1]`;
/** The search box of Attendance & Payroll ('Search employee...', control searchText). */
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search employee")])[1]';

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible, .modal.show, [role=dialog]:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n').replace(/\s+/g, ' ');
}

/** Text of the whole page (windows included), spaces folded. */
async function bodyText(app: App): Promise<string> {
  return ((await app.page.innerText('body').catch(() => '')) || '').replace(/\s+/g, ' ');
}

/** Staff Register > Attendance & Payroll. */
async function attendancePage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/attendance');
  await app.waitText('Attendance');
  await app.sleep(3);
}

/** Type `text` in the search box of Attendance & Payroll ('' clears it). */
async function searchStaff(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `Search ${text}` : 'Clear the search box' });
  await app.sleep(2);
}

/** Is the staff `name` listed on the page now? */
async function listed(app: App, name: string): Promise<boolean> {
  return (await app.page.locator(staffRow(name)).count().catch(() => 0)) > 0;
}

/** Text of the row / list entry that shows `name` (exactly, else within a longer text; '' when none). */
async function rowText(app: App, name: string): Promise<string> {
  const t = await app.page.evaluate((nm) => {
    const leaves = [...document.querySelectorAll('body *')].filter((e) => (e as HTMLElement).childElementCount === 0
      && (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window') && ((e as HTMLElement).innerText || '').includes(nm));
    const leaf = leaves.find((e) => ((e as HTMLElement).innerText || '').trim() === nm) || leaves[0];
    if (!leaf) return '';
    // the table row / list item, else the smallest block that shows more than the name
    let x: Element | null = leaf.closest('tr, li, [role=row]');
    for (let k = 0, y: Element | null = leaf; !x && y && k < 6; k++, y = y.parentElement) {
      if (y !== leaf && ((y as HTMLElement).innerText || '').trim().length > nm.length + 1) x = y;
    }
    return (((x || leaf) as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }, name).catch(() => '');
  await app.note(`Row of ${name}: ${t || '(none)'}`);
  return t;
}

/** A control of the open Add / Edit staff window by its form control name (codekb AddStaffComponent). */
const staffField = (ctl: string) => `xpath=(${LAST}//*[@formcontrolname="${ctl}"])[1]`;

let mobileNo = 0;
/** A 10-digit test mobile number no other staff of this run has. */
function freshMobile(): string {
  mobileNo += 1;
  return `9${String(Date.now()).slice(-7)}${String(mobileNo % 100).padStart(2, '0')}`;
}

/** + Add Staff - F2: the 'Add Staff' window is open. */
async function openAddStaff(app: App): Promise<void> {
  await app.press('F2', { note: "+ Add Staff - F2" });
  await app.waitText('Add Staff');
  await app.sleep(1.5);
}

type StaffValues = { name?: string; mobile?: string; designation?: string; payout?: string; salary?: number | string };

/** Type the given values in the open Add / Edit staff window. */
async function fillStaff(app: App, v: StaffValues): Promise<void> {
  if (v.name !== undefined) await app.fill(staffField('name'), v.name, { insideModal: true, note: `Name ${v.name}` });
  if (v.mobile !== undefined) await app.fill(staffField('mobileNo'), v.mobile, { insideModal: true, note: `Mobile No. ${v.mobile}` });
  if (v.designation !== undefined) await app.fill(staffField('designation'), v.designation, { insideModal: true, note: `Designation ${v.designation}` });
  if (v.payout) {
    const tag = await app.page.locator(staffField('payoutType')).first().evaluate((e) => e.tagName).catch(() => '');
    if (tag === 'SELECT') await app.select(staffField('payoutType'), v.payout, { insideModal: true, note: `Payout type ${v.payout}` });
    else await app.click(`xpath=(${LAST}//*[self::label or self::button or self::span][normalize-space(.)="${v.payout}"])[1]`, { insideModal: true, note: `Payout type ${v.payout}` });
  }
  if (v.salary !== undefined) {
    await app.press('Control+a', { target: staffField('salary') });
    await app.fill(staffField('salary'), v.salary, { insideModal: true, note: `Salary ${v.salary}` });
  }
}

/** Is the Add / Edit staff window open? */
const staffWindowOpen = async (app: App) =>
  (await app.page.locator(`xpath=${LAST}//*[@formcontrolname="salary" or @formcontrolname="mobileNo"]`).count().catch(() => 0)) > 0;

/** F10 in the open staff window; waits (at most 10 s) for it to close. Returns the toasts it caused. */
async function saveStaffWindow(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let t = 0; t < 20 && !app.failed && (await staffWindowOpen(app)); t++) await app.sleep(0.5);
  return toasts();
}

/** A new staff (Monthly, `salary`, a fresh mobile unless given) added from Attendance & Payroll; returns its mobile. */
async function addStaff(app: App, name: string, salary: number = 10000, more: StaffValues = {}): Promise<string> {
  await attendancePage(app);
  await openAddStaff(app);
  const mobile = more.mobile ?? freshMobile();
  await fillStaff(app, { name, mobile, payout: 'Monthly', salary, ...more });
  await app.note(`Add staff ${name}: ${(await saveStaffWindow(app)) || '(no toast)'}`);
  await attendancePage(app);
  await searchStaff(app, name);
  await app.assertVisible(staffRow(name), { note: `${name} is in Attendance & Payroll` });
  return mobile;
}

/** Attendance & Payroll > 'view details' on the staff's row: the staff page is open. */
async function staffPage(app: App, name: string): Promise<void> {
  await attendancePage(app);
  await searchStaff(app, name);
  await app.click(`xpath=(${staffRow(name).slice(6)}//*[self::a or self::button or self::span][contains(translate(normalize-space(.),"VIEWDETAILS","viewdetails"),"view details")])[1]`,
    { note: `view details of ${name}` });
  await app.waitText('Generate Payslip');
  await app.sleep(3);
}

/** Clean-up: staff page > Delete > Yes (soft delete, staff-edit.component.ts deleteStaff). */
async function deleteStaff(app: App, name: string): Promise<void> {
  await staffPage(app, name);
  await app.click(button('Delete'), { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
}

/** Click `sel` and keep the file it downloads (test output folder); returns its path ('' when nothing downloaded). */
async function downloadOf(app: App, sel: string, note: string): Promise<string> {
  const dl = app.page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
  await app.click(sel, { note });
  const d = await dl;
  if (!d) return '';
  const out = path.join(app.outDir, 'downloads', `${Date.now()}_${d.suggestedFilename()}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await d.saveAs(out);
  await app.note(`Downloaded ${d.suggestedFilename()} -> ${out}`);
  return out;
}

/** Click `sel` (it opens the file picker) and choose `file`; without a picker the window's file box is given the file. */
async function chooseFile(app: App, sel: string, file: string, note: string): Promise<void> {
  const chooser = app.page.waitForEvent('filechooser', { timeout: 10000 }).catch(() => null);
  await app.click(sel, { note });
  const fc = await chooser;
  if (fc) await fc.setFiles(file);
  else if (!app.failed) await app.page.locator('input[type="file"]').last().setInputFiles(file);
  await app.note(`Chose ${path.basename(file)} (${(fs.statSync(file).size / 1048576).toFixed(2)} MB)`);
  await app.sleep(3);
}

/** The files of a zip (an .xlsx is one): name -> bytes. */
function unzip(buf: Buffer): Record<string, Buffer> {
  const out: Record<string, Buffer> = {};
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return out;
  let p = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const skip = nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data);
    p += 46 + skip;
  }
  return out;
}

/** The rows of a downloaded sheet: .xlsx (first sheet) or CSV / text; every cell as text. */
function sheetRows(file: string): string[][] {
  const buf = fs.readFileSync(file);
  const xml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  if (buf.length < 4 || buf.readUInt32LE(0) !== 0x04034b50) {
    return buf.toString('utf8').replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim())
      .map((l) => l.split(/[,\t;]/).map((c) => c.replace(/^"|"$/g, '').trim()));
  }
  const z = unzip(buf);
  const shared = [...(z['xl/sharedStrings.xml']?.toString('utf8') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xml(m[1]));
  const sheet = Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const rows: string[][] = [];
  for (const r of (z[sheet]?.toString('utf8') ?? '').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = [];
    for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /r="([A-Z]+)\d+"/.exec(c[1])?.[1] ?? '';
      const col = ref ? [...ref].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1 : cells.length;
      const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? '')?.[1];
      const text = /t="s"/.test(c[1]) ? shared[Number(v)] ?? '' : v !== undefined ? xml(v) : xml(c[2] ?? '');
      cells[col] = text.trim();
    }
    rows.push([...cells].map((x) => x ?? ''));
  }
  return rows;
}

/** A small valid PDF of `bytes` bytes (comment lines fill it up), for the upload size checks. */
function pdfOf(file: string, bytes: number): string {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>'];
  const head = '%PDF-1.4\n';
  const tail = (start: number) => {
    let s = '';
    const offs: number[] = [];
    objs.forEach((o, i) => { offs.push(start + s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = start + s.length;
    return s + `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
      + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  };
  const fill = Math.max(0, bytes - head.length - tail(0).length - 64);
  const line = `%${'x'.repeat(98)}\n`;
  const padding = line.repeat(Math.floor(fill / line.length));
  const start = head.length + padding.length;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, head + padding + tail(start), 'latin1');
  return file;
}
// ---- end of payroll steps

const TEMPLATE = `xpath=(${LAST}//*[self::a or self::button or self::span][contains(translate(normalize-space(.),"TEMPLATE","template"),"template")])[last()]`;
const IMPORT = `xpath=(${LAST}//*[self::a or self::button or self::label or self::span][contains(normalize-space(.),"Import from Excel")])[last()]`;

/** The ~6 MB CSV: the template's header + one valid staff row (+ a filler column). */
function bigCsv(file: string, header: string[], staff: { name: string; mobile: string; salary: number }): string {
  const cells = header.map((h) => (/mobile/i.test(h) ? staff.mobile : /salary/i.test(h) ? String(staff.salary) : /payout/i.test(h) ? 'Monthly'
    : /\bname\b/i.test(h) && !/employee|emp/i.test(h) ? staff.name : ''));
  const filler = 'x'.repeat(Math.ceil(6.2 * 1048576));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${[...header, 'Filler'].join(',')}\n${[...cells, filler].join(',')}\n`, 'utf8');
  return file;
}

test('Staff import file larger than 5 MB is refused → F2 → Import from Excel → 6 MB file → refused with a size message (limit 5 MB) → no staff created',
  { tag: ['@TC_COTH_017', '@p3', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_017', createsData: true });
  const name = os.freshName('QA_Staff_Import_COTH_017');
  const big = path.join(app.outDir, 'QA_staff_import_6MB.csv');
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendancePage(app);
    });

    await test.step("3. Press F2 (or click '+ Add Staff - F2'); the 'Add Staff' window opens", async () => {
      await openAddStaff(app);
      // precondition: a CSV larger than 5 MB in the template format (made from the template of this window)
      const tpl = await downloadOf(app, TEMPLATE, 'Import template download (for the file format)');
      expect(tpl, 'the template downloads (its header gives the file format)').not.toBe('');
      const header = (sheetRows(tpl)[0] || []).filter((h) => h);
      expect(header.length, 'the template has a header row').toBeGreaterThan(0);
      bigCsv(big, header, { name, mobile: freshMobile(), salary: 10000 });
      expect(fs.statSync(big).size, 'the import file is larger than 5 MB').toBeGreaterThan(5 * 1048576);
    });

    let before = '';
    await test.step("4-5. Click 'Import from Excel'; Choose the 6 MB file", async () => {
      before = await windows(app);
      toasts = os.watchToasts(app);
      await chooseFile(app, IMPORT, big, "'Import from Excel': choose the 6 MB file");
    });

    await test.step('6. Read the message', async () => {
      const shown = await toasts();
      const after = await windows(app);
      await app.note(`After choosing the 6 MB file: toasts '${shown}' | window '${after.slice(0, 300)}'`);
      const SIZE = /5\s*MB|file size|too (large|big)|larger than|exceeds/i;
      // a size hint that was in the window before the file was chosen does not count
      expect(SIZE.test(shown) || (SIZE.test(after) && !SIZE.test(before)), 'the file is refused with a size message (limit 5 MB)').toBe(true);
    });

    await test.step('7. Check the staff list', async () => {
      await app.press('Escape', { optional: true, note: 'Close the Add Staff window' });
      await app.click(YES, { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
      await attendancePage(app);
      await searchStaff(app, name);
      expect(await listed(app, name), 'no staff is created from the file').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await attendancePage(app);
      await searchStaff(app, name);
      if (await listed(app, name)) await deleteStaff(app, name);   // only when a failing run imported it
      await os.home(app);
    });
  }
});
