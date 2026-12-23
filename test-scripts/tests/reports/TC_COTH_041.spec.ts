// TC_COTH_041: Leave balance Export downloads STAFF, TAKEN, REMAINING per staff   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: two NEW staff QA_Staff_A_COTH_041_<time> (Monthly, Salary 30000) and
// QA_Staff_B_COTH_041_<time> (Monthly, Salary 12000), each with a test mobile; QA_Staff_A is marked PL today in Attendance
// & Payroll and the PL request is approved in Approvals & Leave. When the leave balance table shows no leave type, a leave
// type 'QA_PL' is added in Staff Register > Settings.
// Data notes: company QA GST Billing General (payroll is common to all trades). Routes /payroll/attendance,
// /payroll/approvalsleave (leave balance table STAFF, one column per leave type, TAKEN, REMAINING; '↓ Export'
// exportLeaveBalance), /payroll/settings ('Add leave type') - backend/knowledge/extra/masters_b.yaml. Payroll helpers of
// accounting/TC_COTH_052 (fields by caption).
// QUESTION: the exported file name, the leave-type column captions and the Approve / Add leave type controls are not recorded.
// Destructive: adds two staff, one PL mark and its approval (and maybe a leave type) in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---- payroll steps (local: no payroll helper in lib/). Routes and captions from backend/knowledge/extra/masters_b.yaml
// (Staff Attendance & Payroll /payroll/attendance, Run Payroll /payroll/runpayroll, Staff page /payroll/staffedit/:id);
// the windows' selectors are NOT recorded anywhere: fields are found by their caption, buttons by their text.
const LAST = '(//ngb-modal-window)[last()]';
/** The input / select right after the caption `label` in the open window. */
const field = (label: string, tag = 'input') =>
  `xpath=(${LAST}//*[starts-with(normalize-space(text()),"${label}")]/following::${tag}[1])[1]`;
/** The button whose text contains `text` (in the open window when `inWindow`). */
const button = (text: string, inWindow = false) =>
  `xpath=(${inWindow ? LAST : ''}//button[contains(normalize-space(.),"${text}")])[1]`;
/** A row (table or grid) of the page that shows `name`. */
const staffRow = (name: string) => `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])[1]`;

/** yyyy-mm of this month + `add` months. */
function monthOf(add = 0): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible, .modal.show, [role=dialog]:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n').replace(/\s+/g, ' ');
}

/** The cells of the staff's row, by the column headers of its table (upper-cased header -> cell text). */
async function rowCells(app: App, name: string): Promise<Record<string, string>> {
  const cells = await app.page.evaluate((nm) => {
    const rows = [...document.querySelectorAll('tr, [role=row]')].filter((r) => (r as HTMLElement).getClientRects().length
      && [...r.querySelectorAll('*')].some((e) => (e as HTMLElement).childElementCount === 0 && ((e as HTMLElement).innerText || '').trim() === nm));
    const r = rows[0] as HTMLElement | undefined;
    if (!r) return {};
    const out: Record<string, string> = {};
    const table = r.closest('table');
    if (table) {
      const heads = [...table.querySelectorAll('thead th')].map((h) => ((h as HTMLElement).innerText || '').trim().toUpperCase());
      [...r.querySelectorAll('td')].forEach((c, i) => { out[heads[i] || String(i)] = ((c as HTMLElement).innerText || '').trim(); });
    } else {
      const grid = r.closest('.ag-root');
      r.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        const h = grid?.querySelector(`.ag-header-cell[col-id="${id}"]`) as HTMLElement | null;
        out[((h?.innerText || id).trim()).toUpperCase()] = ((c as HTMLElement).innerText || '').trim();
      });
    }
    return out;
  }, name);
  await app.note(`Row of ${name}: ${JSON.stringify(cells)}`);
  return cells as Record<string, string>;
}

/** The value of the column whose header starts with `head` (case-insensitive) in `cells`. */
const col = (cells: Record<string, string>, head: string) =>
  Object.entries(cells).find(([k]) => k.startsWith(head.toUpperCase()))?.[1] ?? '';

/** Staff Register > Attendance & Payroll. */
async function attendancePage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/attendance');
  await app.waitText('Attendance');
  await app.sleep(3);
}

/** + Add Staff (F2): Name, Mobile No., Payout type Monthly, Salary; F10. Returns the mobile number typed. */
async function addStaff(app: App, name: string, salary: number): Promise<string> {
  await attendancePage(app);
  await app.click(button('Add Staff'), { note: '+ Add Staff · F2' });
  await app.waitText('Salary');
  await app.sleep(1.5);
  await app.fill(field('Name'), name, { insideModal: true, note: `Name ${name}` });
  await app.fill(field('Mobile'), '{{mobile}}', { insideModal: true, note: 'Mobile No.' });
  const mobile = (await app.page.locator(field('Mobile')).first().inputValue().catch(() => '')).trim();
  await app.select(field('Payout type', 'select'), 'Monthly', { optional: true, insideModal: true, note: 'Payout type Monthly' });
  await app.fill(field('Salary'), salary, { insideModal: true, note: `Salary ${salary}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the staff (F10)' });
  for (let t = 0; t < 20 && !(await toasts()) && /Salary/.test(await windows(app)); t++) await app.sleep(0.5);
  await app.note(`Add staff ${name}: ${(await toasts()) || '(no toast)'}`);
  await attendancePage(app);
  await app.assertVisible(staffRow(name), { note: `${name} is in Attendance & Payroll` });
  return mobile;
}

/** Staff Register > Run Payroll for the month `ym` (yyyy-mm). */
async function runPayroll(app: App, ym: string): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/runpayroll');
  await app.waitText('Run Payroll');
  await app.sleep(3);
  const box = app.page.locator('input[type="month"]').first();
  if (await box.count()) {
    await box.fill(ym);
    await box.dispatchEvent('change');
    await app.note(`Period ${ym}`);
  } else {
    // QUESTION: the period picker is not a month input: its control is not recorded
    await app.note(`No month input found: the period shown is used (${ym} wanted)`);
  }
  await app.sleep(3);
}

/** Tick the staff's row, Pay Selected (1): the Pay Salary dialog is open. */
async function openPaySalary(app: App, name: string): Promise<void> {
  await app.click(`${staffRow(name)}//input[@type="checkbox"]`, { note: `Tick ${name}` });
  await app.sleep(1);
  await app.click(button('Pay Selected'), { note: 'Pay Selected (1)' });
  await app.waitText('Pay via');
  await app.sleep(1.5);
}

/** In the open Pay Salary dialog: Pay via Cash, today, no payslip sending; F10. */
async function confirmPay(app: App): Promise<string> {
  const pv = app.page.locator(field('Pay via', 'select')).first();
  const cash = await pv.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /^Cash/i.test(t)) || '').catch(() => '');
  await app.select(field('Pay via', 'select'), cash || 'Cash (from Daily Cashbook)', { insideModal: true, note: 'Pay via Cash' });
  // payslips must not go out on WhatsApp to the test mobile numbers
  const send = app.page.locator(`xpath=${LAST}//label[contains(normalize-space(.),"payslip")]//input[@type="checkbox"]`).first();
  if ((await send.count()) && (await send.isChecked().catch(() => false))) await send.uncheck().catch(() => undefined);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Confirm the payment (F10)' });
  for (let t = 0; t < 20 && /Pay via/.test(await windows(app)); t++) await app.sleep(0.5);
  return toasts();
}

/** Pay the staff for the month through Run Payroll (Cash, today). */
async function payViaRun(app: App, name: string, ym: string): Promise<void> {
  await runPayroll(app, ym);
  await openPaySalary(app, name);
  await app.note(`Pay: ${await confirmPay(app)}`);
  await runPayroll(app, ym);
  expect(col(await rowCells(app, name), 'STATUS'), `${name} is Paid for ${ym}`).toMatch(/^Paid/i);
}

/** Choose the month `ym` (yyyy-mm) in the open register / page (its month input), as runPayroll does. */
async function chooseMonth(app: App, ym: string): Promise<void> {
  const box = app.page.locator('input[type="month"]').first();
  if (await box.count()) {
    await box.fill(ym);
    await box.dispatchEvent('change');
    await app.note(`Month ${ym}`);
  } else {
    // QUESTION: the month picker is not a month input: its control is not recorded
    await app.note(`No month input found: the month shown is used (${ym} wanted)`);
  }
  await app.sleep(3);
}

/** The table (or grid) of the page that has a header starting with `head`: upper-cased headers and every body row. */
async function readTable(app: App, head: string): Promise<{ heads: string[]; rows: string[][] }> {
  const t = await app.page.evaluate((hd) => {
    const H = hd.toUpperCase();
    for (const table of [...document.querySelectorAll('table')] as HTMLElement[]) {
      if (!table.getClientRects().length || table.closest('ngb-modal-window')) continue;
      const heads = [...table.querySelectorAll('thead th')].map((h) => ((h as HTMLElement).innerText || '').trim().toUpperCase());
      if (!heads.some((h) => h.startsWith(H))) continue;
      const rows = [...table.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map((c) => ((c as HTMLElement).innerText || '').trim()));
      const foot = [...table.querySelectorAll('tfoot tr')].map((r) => [...r.querySelectorAll('td, th')].map((c) => ((c as HTMLElement).innerText || '').trim()));
      return { heads, rows: [...rows, ...foot] };
    }
    const grid = [...document.querySelectorAll('.ag-root')].find((g) => [...g.querySelectorAll('.ag-header-cell')].some((h) => ((h as HTMLElement).innerText || '').trim().toUpperCase().startsWith(H)));
    if (!grid) return { heads: [] as string[], rows: [] as string[][] };
    const ids = [...grid.querySelectorAll('.ag-header-cell[col-id]')].map((h) => h.getAttribute('col-id')!);
    const heads = [...grid.querySelectorAll('.ag-header-cell[col-id]')].map((h) => ((h as HTMLElement).innerText || '').trim().toUpperCase());
    const rows = [...grid.querySelectorAll('[role=row][row-index]')].map((r) => ids.map((id) => ((r.querySelector(`[col-id="${id}"]`) as HTMLElement | null)?.innerText || '').trim()));
    return { heads, rows };
  }, head);
  await app.note(`Table '${head}': ${JSON.stringify(t.heads)} ${t.rows.length} rows`);
  return t;
}

/** The cell of column `head` (header starts with it) in a row of `t`. */
const cellOf = (t: { heads: string[] }, row: string[], head: string): string => {
  const i = t.heads.findIndex((h) => h.startsWith(head.toUpperCase()));
  return i < 0 ? '' : row[i] ?? '';
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const ymOf = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
/** The month whose days 1..6 are all in the past: this month from the 7th on, else the previous month. */
function pastMonth(): Date {
  const t = new Date();
  return t.getDate() >= 7 ? new Date(t.getFullYear(), t.getMonth(), 1) : new Date(t.getFullYear(), t.getMonth() - 1, 1);
}

/** Attendance & Payroll on the date `d` (the page's date box, else the previous-day arrow from today). */
async function attendanceOn(app: App, d: Date): Promise<void> {
  await attendancePage(app);
  const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const box = app.page.locator('input[type="date"]').first();
  if (await box.count()) {
    await box.fill(iso);
    await box.dispatchEvent('change');
    await app.note(`Attendance date ${iso}`);
  } else {
    // QUESTION: the date navigator is not recorded: the previous-day arrow is clicked once per day back from today
    const t = new Date();
    const back = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - d.getTime()) / 86400000);
    for (let i = 0; i < back; i++) {
      await app.click('xpath=(//button[@title="Previous day" or @aria-label="Previous day" or @title="Previous" or normalize-space()="‹" or normalize-space()="<" or contains(@class,"prev")][not(ancestor::ngb-modal-window)])[1]', { note: `Previous day (${i + 1}/${back})` });
      await app.sleep(1);
    }
  }
  await app.sleep(3);
}

/** Mark the staff's attendance code (P, A, HD, PL, WO, OD) on the date shown: each choice saves at once (KB). */
async function mark(app: App, name: string, code: string): Promise<void> {
  // QUESTION: the per-staff MARK ATTENDANCE control is not recorded; the row's choice with the code's text is clicked
  await app.click(`${staffRow(name)}//*[self::button or self::label or self::span or self::a][normalize-space()="${code}"]`, { note: `Mark ${name} ${code}` });
  await app.sleep(2);
}

/** Run a short Python reader on a downloaded file (the same interpreter rs.fileText uses). */
function py(code: string, file: string): string {
  const exe = fs.existsSync(path.resolve('..', '.venv', 'Scripts', 'python.exe')) ? path.resolve('..', '.venv', 'Scripts', 'python.exe') : 'python';
  try {
    return execFileSync(exe, ['-I', '-c', code, file], { encoding: 'utf-8' });
  } catch (e) {
    return `ERROR ${String(e).slice(0, 200)}`;
  }
}

/** An Excel file: its sheet names and the rows of its first sheet (cells as text). CSV is read as text. */
function xlsx(file: string): { sheets: string[]; rows: string[][] } {
  if (!file || !fs.existsSync(file)) return { sheets: [], rows: [] };
  if (/\.csv$/i.test(file)) return { sheets: [], rows: fs.readFileSync(file, 'utf-8').split(/\r?\n/).filter(Boolean).map((l) => l.split(',').map((c) => c.replace(/^"|"$/g, '').trim())) };
  const out = py('import sys,json,openpyxl\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True)\nws=wb.worksheets[0]\n'
    + 'print(json.dumps({"sheets":wb.sheetnames,"rows":[["" if c is None else str(c).strip() for c in r] for r in ws.iter_rows(values_only=True)]}))', file);
  try { return JSON.parse(out); } catch { return { sheets: [], rows: [] }; }
}
// ---- end of payroll steps

async function approvalsPage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/approvalsleave');
  await app.waitText('Approvals');
  await app.sleep(3);
}

/** Leave-type columns of the balance table: the headers between STAFF and TAKEN. */
const leaveCols = (heads: string[]) => {
  const s = heads.findIndex((h) => h.startsWith('STAFF'));
  const t = heads.findIndex((h) => h.startsWith('TAKEN'));
  return s >= 0 && t > s ? heads.slice(s + 1, t) : [];
};

test('Leave balance Export downloads STAFF, TAKEN, REMAINING per staff',
  { tag: ['@TC_COTH_041', '@p3', '@reports', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_041', createsData: true });
  const a = os.freshName('QA_Staff_A_COTH_041');
  const b = os.freshName('QA_Staff_B_COTH_041');
  let screen: { heads: string[]; rows: string[][] } = { heads: [], rows: [] };
  let file = '';

  await test.step('Precondition: two active QA staff; at least one leave type; one staff has a PL day marked and approved this year', async () => {
    await app.useCompany(os.COMPANY);
    await addStaff(app, a, 30000);
    await addStaff(app, b, 12000);
    await approvalsPage(app);
    if (!leaveCols((await readTable(app, 'TAKEN')).heads).length) {
      await os.home(app);
      await app.goto('/payroll/settings');
      await app.sleep(3);
      await app.click(button('Add leave type'), { note: 'Add leave type (no leave type exists)' });
      await app.sleep(1.5);
      await app.fill(field('Name'), 'QA_PL', { insideModal: true, note: 'Leave type QA_PL' });
      await app.press('F10', { note: 'Save the leave type' });
      await app.sleep(3);
    }
    await attendancePage(app);
    await mark(app, a, 'PL');
    await approvalsPage(app);
    await app.click(`xpath=(//*[normalize-space(text())="${a}"]/ancestor::*[.//button[contains(normalize-space(.),"Approve")]][1]//button[contains(normalize-space(.),"Approve")])[1]`, { note: `Approve the PL of ${a}` });
    await app.sleep(3);
  });

  await test.step('1. Open Staff Register > Approvals & Leave', async () => {
    await approvalsPage(app);
  });

  await test.step('2. In the leave balance table note, per staff, the TAKEN and REMAINING values', async () => {
    screen = await readTable(app, 'TAKEN');
    await app.screenshot('TC_COTH_041');
    for (const s of [a, b]) expect(screen.rows.some((r) => cellOf(screen, r, 'STAFF') === s), `${s} is in the leave balance table`).toBe(true);
  });

  await test.step("3. Click the 'Export' button", async () => {
    const toasts = os.watchToasts(app);
    await app.download(button('Export'), { note: '↓ Export', timeoutMs: 60000 });
    file = String(app.vars.download ?? '');
    await app.note(`Exported file: ${path.basename(file)}`);
    expect(await toasts(), 'a file is downloaded (no error message)').not.toMatch(/error|unable|failed/i);
    expect(file && fs.existsSync(file) && fs.statSync(file).size > 0, 'a file is downloaded').toBe(true);
  });

  await test.step('4-5. Open the downloaded file in Excel; compare each row of the file with the screen table', async () => {
    const x = xlsx(file);
    const hi = x.rows.findIndex((r) => r.some((c) => /^staff$/i.test(c.trim())));
    expect(hi, 'the file has a STAFF column').toBeGreaterThanOrEqual(0);
    const heads = x.rows[hi].map((h) => h.trim().toUpperCase());
    expect(heads, 'the file has a TAKEN column').toContain('TAKEN');
    expect(heads, 'the file has a REMAINING column').toContain('REMAINING');
    expect(leaveCols(heads), 'one column per leave type, as on the screen').toEqual(leaveCols(screen.heads));
    expect(leaveCols(heads).length, 'at least one leave type column').toBeGreaterThan(0);
    const data = x.rows.slice(hi + 1).filter((r) => r.some((c) => c));
    const fcell = (r: string[], h: string) => r[heads.indexOf(h)] ?? '';
    const screenStaff = screen.rows.map((r) => cellOf(screen, r, 'STAFF')).filter(Boolean).sort();
    expect(data.map((r) => fcell(r, 'STAFF')).filter(Boolean).sort(), 'there is one row per active staff (the screen rows)').toEqual(screenStaff);
    for (const r of screen.rows) {
      const name = cellOf(screen, r, 'STAFF');
      if (!name) continue;
      const fr = data.find((d) => fcell(d, 'STAFF') === name)!;
      expect(os.num(fcell(fr, 'TAKEN')), `${name}: TAKEN in the file = screen`).toBe(os.num(cellOf(screen, r, 'TAKEN')));
      expect(os.num(fcell(fr, 'REMAINING')), `${name}: REMAINING in the file = screen`).toBe(os.num(cellOf(screen, r, 'REMAINING')));
    }
  });

  await os.home(app);
});
