// TC_COTH_030: Export on Attendance & Payroll downloads the day's attendance   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: two staff QA_Staff_A/B_COTH_030_<time> (Monthly, Salary 10000, fresh test mobiles)
// marked P and A for today (the precondition 'attendance marked for today for at least two staff'); deleted at the end.
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). exportAttendance (attendance.component.ts).
// QUESTION: file name and columns are UNVERIFIED in the sheet: the file is read as .xlsx or CSV; the status of a staff is
// the cell of its row that is the code (P / A) or its word (Present / Absent).
// Destructive: two staff with one day of attendance.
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

const pad2 = (n: number) => String(n).padStart(2, '0');
/** yyyy-mm-dd of a local date. */
const isoOf = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
/** yyyy-mm-dd of `from` (default today) + `n` days. */
function dayOf(n = 0, from: Date = new Date()): string {
  return isoOf(new Date(from.getFullYear(), from.getMonth(), from.getDate() + n));
}
const dateOf = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The day `iso` as the app may write it: dd-mm-yyyy, dd/mm/yyyy, yyyy-mm-dd, '5 Dec 2026', 'Dec 5, 2026'. */
function dateRe(iso: string): RegExp {
  const [y, m, d] = iso.split('-').map(Number);
  const mon = MON[m - 1];
  return new RegExp(`(\\b0?${d}[-/.]0?${m}[-/.]${y}\\b|\\b${y}-${pad2(m)}-${pad2(d)}\\b|\\b0?${d}(st|nd|rd|th)?\\s+${mon}[a-z]*\\.?,?\\s+${y}\\b|\\b${mon}[a-z]*\\.?\\s+0?${d},?\\s+${y}\\b)`, 'i');
}

/** The previous / next arrow of the date (or month) navigator - not recorded: found by title, class or arrow sign. */
const PREV = 'xpath=(//button[not(ancestor::ngb-modal-window)][contains(translate(concat(@title," ",@aria-label," ",@class),"PREVIOUS","previous"),"prev") or normalize-space(.)="‹" or normalize-space(.)="<" or normalize-space(.)="«" or normalize-space(.)="❮" or .//*[contains(@class,"chevron-left") or contains(@class,"arrow-left") or contains(@class,"angle-left")]])[1]';
const NEXT = 'xpath=(//button[not(ancestor::ngb-modal-window)][contains(translate(concat(@title," ",@aria-label," ",@class),"NEXT","next"),"next") or normalize-space(.)="›" or normalize-space(.)=">" or normalize-space(.)="»" or normalize-space(.)="❯" or .//*[contains(@class,"chevron-right") or contains(@class,"arrow-right") or contains(@class,"angle-right")]])[1]';

/** The date the attendance date navigator shows (yyyy-mm-dd), read next to its Today button; '' when none is found. */
async function shownDate(app: App): Promise<string> {
  return app.page.evaluate(() => {
    const MONS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const iso = (y: string | number, m: string | number, d: string | number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const read = (t: string): string => {
      let m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t);
      if (m) return iso(m[1], m[2], m[3]);
      m = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/.exec(t);
      if (m) return iso(m[3], +m[2], +m[1]);
      m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/.exec(t);
      if (m && MONS.includes(m[2].slice(0, 3).toLowerCase())) return iso(m[3], MONS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]);
      m = /\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/.exec(t);
      if (m && MONS.includes(m[1].slice(0, 3).toLowerCase())) return iso(m[3], MONS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]);
      return '';
    };
    const today = [...document.querySelectorAll('button, a, span')].find((e) => (e as HTMLElement).getClientRects().length
      && ((e as HTMLElement).innerText || '').trim() === 'Today' && !e.closest('ngb-modal-window'));
    for (let x = today?.parentElement ?? null, k = 0; x && k < 5; x = x.parentElement, k++) {
      const vals = [...x.querySelectorAll('input')].map((i) => (i as HTMLInputElement).value).join(' ');
      const got = read(vals) || read((x as HTMLElement).innerText || '');
      if (got) return got;
    }
    return '';
  }).catch(() => '');
}

/** Move the attendance date navigator to the day `iso` (a date box is filled; else the arrows are clicked day by day). */
async function goToDate(app: App, iso: string): Promise<void> {
  const box = app.page.locator('input[type="date"]:visible').first();
  if ((await box.count().catch(() => 0)) && !app.failed) {
    await box.fill(iso);
    await box.dispatchEvent('change');
    await app.note(`Date box: ${iso}`);
    await app.sleep(2);
  }
  for (let i = 0; i < 120 && !app.failed; i++) {
    const now = await shownDate(app);
    if (!now || now === iso) break;
    await app.click(now > iso ? PREV : NEXT, { note: `${now > iso ? 'Previous' : 'Next'} day (shown ${now}, wanted ${iso})` });
    await app.sleep(1.2);
  }
  expect(await shownDate(app), `the date navigator shows ${iso}`).toBe(iso);
}

/** The attendance codes of MARK ATTENDANCE (P Present, A Absent, HD Half day, PL Paid leave, WO Weekly off, OD Out duty). */
const CODES = ['P', 'A', 'HD', 'PL', 'WO', 'OD'];

/** Click the code `code` in the staff's row (each choice saves at once: POST Attendance/Save). */
async function mark(app: App, name: string, code: string): Promise<void> {
  await app.click(`xpath=(${staffRow(name).slice(6)}//*[self::button or self::label or self::span or self::a][normalize-space(text())="${code}"])[1]`,
    { note: `${code} for ${name}` });
  await app.sleep(2);
}

/**
 * Every staff row of the attendance list with the code shown as chosen ('' = none chosen). The look of a chosen code is
 * not recorded: a code counts as chosen when it (or its parent) has an active / selected / checked class, aria-pressed /
 * aria-checked = true, or its radio box is checked.
 */
async function rowStatuses(app: App): Promise<{ text: string; status: string }[]> {
  const rows = await app.page.evaluate((codes) => {
    const out: { text: string; status: string }[] = [];
    const rs = [...document.querySelectorAll('tbody tr, [role=row]')].filter((r) => (r as HTMLElement).getClientRects().length && !r.closest('ngb-modal-window'));
    for (const r of rs) {
      const opts = [...r.querySelectorAll('button, label, span, a')].filter((e) => codes.includes(((e as HTMLElement).innerText || '').trim()));
      if (!opts.length) continue;
      const on = (e: Element) => {
        let x: Element | null = e;
        for (let k = 0; x && k < 2; k++, x = x.parentElement) {
          if (/\b(active|selected|checked)\b/i.test(String((x as HTMLElement).className)) || x.getAttribute('aria-pressed') === 'true'
            || x.getAttribute('aria-checked') === 'true') return true;
        }
        const id = (e as HTMLLabelElement).htmlFor;
        const box = (id ? document.getElementById(id) : null) || e.querySelector('input') || e.previousElementSibling;
        return !!box && box.tagName === 'INPUT' && (box as HTMLInputElement).checked;
      };
      const chosen = opts.find(on);
      out.push({ text: ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim(), status: chosen ? ((chosen as HTMLElement).innerText || '').trim() : '' });
    }
    return out;
  }, CODES).catch(() => [] as { text: string; status: string }[]);
  await app.note(`Attendance rows: ${JSON.stringify(rows.map((r) => [r.text.slice(0, 40), r.status]))}`);
  return rows;
}

/** The code shown as chosen for the staff `name` ('(no row)' when the staff is not listed). */
async function statusOf(app: App, name: string): Promise<string> {
  const r = (await rowStatuses(app)).find((x) => x.text.includes(name));
  return r ? r.status : '(no row)';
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

test("Export on Attendance & Payroll downloads the day's attendance → two staff marked P and A today → Today → Export → one row per staff with the day's status",
  { tag: ['@TC_COTH_030', '@p3', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_030', createsData: true });
  const marks: [string, string, RegExp][] = [
    [os.freshName('QA_Staff_A_COTH_030'), 'P', /^(P|Present)$/i],
    [os.freshName('QA_Staff_B_COTH_030'), 'A', /^(A|Absent)$/i],
  ];
  let file = '';

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      for (const [s, code] of marks) {
        await addStaff(app, s, 10000);
        await goToDate(app, dayOf(0));
        await mark(app, s, code);   // precondition: attendance marked for today
      }
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendancePage(app);
    });

    await test.step('3. Make sure today is selected', async () => {
      await app.click(button('Today'), { note: 'Today' });
      await app.sleep(2);
      expect(await shownDate(app), 'today is selected').toBe(dayOf(0));
      for (const [s, code] of marks) expect(await statusOf(app, s), `${s} shows ${code} today`).toBe(code);
    });

    await test.step('4. Click Export', async () => {
      file = await downloadOf(app, button('Export'), 'Export');
      expect(file, 'a file downloads').not.toBe('');
    });

    await test.step('5. Open the downloaded file', async () => {
      const rows = sheetRows(file);
      await app.note(`Export rows: ${rows.length} ${JSON.stringify(rows.slice(0, 5))}`);
      for (const [s, code, re] of marks) {
        const mine = rows.filter((r) => r.some((c) => c.includes(s)));
        expect(mine.length, `one row for ${s}`).toBe(1);
        expect(mine[0].some((c) => re.test(c.trim())), `the row of ${s} has the status ${code} of the selected day`).toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      for (const [s] of marks) await deleteStaff(app, s);
      await os.home(app);
    });
  }
});
