// TC_COTH_068: Salary Register totals equal Run Payroll totals for the month and export to Excel/PDF   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW staff QA_Staff_A_COTH_068_<time> (Monthly, Salary 30000, a test mobile) paid for
// this month through Run Payroll > Pay Selected (Pay via Cash, payslip sending off) - the TC_COTH_054 flow - so the month
// has paid staff.
// Data notes: company QA GST Billing General (payroll is common to all trades). Routes /payroll/runpayroll and
// /payroll/reports/salaryregister (columns STAFF, ROLE, DAYS, GROSS, ADDITIONS, DEDUCTIONS, NET PAID, STATUS, MODE; buttons
// ↓ Excel, PDF, Print - backend/knowledge/extra/masters_b.yaml). Payroll helpers of accounting/TC_COTH_052.
// QUESTION: the KB says PayrollSalaryRegister has no writer in the code (the register may stay empty) and Run Payroll lists
// unpaid staff too: the sheet's equality of totals is asserted as written.
// QUESTION: a totals row is used when the table has one, else the column is summed.
// Destructive: adds a staff and records one salary payment in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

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

/** Total of the column `head`: the table's total row when there is one, else the sum of the staff rows. */
function colTotal(t: { heads: string[]; rows: string[][] }, head: string): number {
  const i = t.heads.findIndex((h) => h.startsWith(head));
  if (i < 0) return NaN;
  const tot = t.rows.find((r) => /^(grand\s*)?total/i.test((r[0] ?? '').trim()));
  if (tot) return os.num(tot[i]);
  return Math.round(t.rows.reduce((s, r) => s + os.num(r[i]), 0) * 100) / 100;
}

test('Salary Register totals equal Run Payroll totals for the month and export to Excel/PDF',
  { tag: ['@TC_COTH_068', '@p2', '@reports', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_068', createsData: true });
  const staff = os.freshName('QA_Staff_A_COTH_068');
  const ym = monthOf(0);
  const run: Record<string, number> = {};
  let reg: { heads: string[]; rows: string[][] } = { heads: [], rows: [] };

  await test.step('Precondition: a month with paid staff exists (TC_COTH_054)', async () => {
    await app.useCompany(os.COMPANY);
    await addStaff(app, staff, 30000);
    await payViaRun(app, staff, ym);
  });

  await test.step('1. Open Staff Register > Run Payroll for that month and note totals of GROSS, ADDITIONS, DEDUCTIONS, NET PAYABLE', async () => {
    await runPayroll(app, ym);
    const t = await readTable(app, 'GROSS');
    for (const h of ['GROSS', 'ADDITIONS', 'DEDUCTIONS', 'NET PAYABLE']) run[h] = colTotal(t, h);
    await app.note(`Run Payroll totals ${ym}: ${JSON.stringify(run)}`);
    expect(run.GROSS, 'Run Payroll has a gross total (the paid staff is in it)').toBeGreaterThanOrEqual(30000);
  });

  await test.step('2. Open Staff Register > Reports > Salary Register', async () => {
    await os.home(app);
    await app.goto('/payroll/reports/salaryregister');
    await app.waitText('Salary Register');
    await app.sleep(3);
  });

  await test.step('3. Choose the same month', async () => {
    await chooseMonth(app, ym);
    reg = await readTable(app, 'GROSS');
    await app.screenshot('TC_COTH_068');
    expect(reg.rows.some((r) => r.includes(staff)), `the paid staff ${staff} is in the Salary Register`).toBe(true);
  });

  await test.step('4. Compare the totals with Run Payroll', async () => {
    expect(colTotal(reg, 'GROSS'), 'gross total = Run Payroll').toBe(run.GROSS);
    expect(colTotal(reg, 'ADDITIONS'), 'additions total = Run Payroll').toBe(run.ADDITIONS);
    expect(colTotal(reg, 'DEDUCTIONS'), 'deductions total = Run Payroll').toBe(run.DEDUCTIONS);
    expect(colTotal(reg, 'NET PAID'), 'net paid total = Run Payroll NET PAYABLE').toBe(run['NET PAYABLE']);
  });

  await test.step('5. Click Excel and open the file', async () => {
    await app.download(button('Excel'), { note: '↓ Excel', timeoutMs: 60000 });
    const file = String(app.vars.download ?? '');
    const name = path.basename(file).replace(/^\d+_/, '');
    expect(name, `Excel file SalaryRegister_${ym}.xlsx`).toBe(`SalaryRegister_${ym}.xlsx`);
    const x = xlsx(file);
    expect(x.sheets, "with sheet 'Salary Register'").toContain('Salary Register');
    expect(x.rows.some((r) => r.includes(staff)), 'the file lists the paid staff').toBe(true);
  });

  await test.step('6. Click PDF and open the file', async () => {
    await app.download(button('PDF'), { note: 'PDF', timeoutMs: 60000 });
    const file = String(app.vars.download ?? '');
    const pages = JSON.parse(py('import sys,json,pypdf\nr=pypdf.PdfReader(sys.argv[1])\n'
      + 'print(json.dumps([[float(p.mediabox.width),float(p.mediabox.height),int(p.get("/Rotate",0) or 0)] for p in r.pages]))', file).trim() || '[]') as number[][];
    expect(pages.length, 'the PDF has pages').toBeGreaterThan(0);
    const [w, h, rot] = pages[0];
    const [long, short] = rot % 180 ? [h, w] : [w, h];
    expect(long > short, 'the PDF is landscape').toBe(true);
    expect(Math.round(long), 'A4 landscape width (842 pt)').toBeGreaterThanOrEqual(840);
    expect(Math.round(long), 'A4 landscape width (842 pt)').toBeLessThanOrEqual(843);
    expect(Math.round(short), 'A4 landscape height (595 pt)').toBeGreaterThanOrEqual(594);
    expect(Math.round(short), 'A4 landscape height (595 pt)').toBeLessThanOrEqual(596);
    const text = rs.fileText(file);
    expect(text, 'the PDF has the same table (the paid staff)').toContain(staff);
    expect(text.toUpperCase(), 'the PDF has the same table (GROSS column)').toContain('GROSS');
  });

  await os.home(app);
});
