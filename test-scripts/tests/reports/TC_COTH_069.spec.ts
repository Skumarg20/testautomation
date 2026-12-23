// TC_COTH_069: Salary Register Print opens a print preview   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW staff QA_Staff_A_COTH_069_<time> (Monthly, Salary 30000) paid for this month
// through Run Payroll > Pay Selected (Cash, payslip sending off), so the month has data.
// Data notes: company QA GST Billing General. Salary Register route /payroll/reports/salaryregister (masters_b.yaml).
// The browser print is caught (window.print replaced before the click, as accounting/TC_COTH_065 does) so no print dialog
// blocks the run; a print preview tab or window also counts.
// QUESTION: the sheet notes the code's printRegister() is an empty TODO, so Print likely does nothing: the sheet's expected
// result (a preview opens; nothing happening is a defect) is asserted.
// Destructive: adds a staff and records one salary payment in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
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
// ---- end of payroll steps

test('Salary Register Print opens a print preview',
  { tag: ['@TC_COTH_069', '@p3', '@reports', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_069', createsData: true });
  const staff = os.freshName('QA_Staff_A_COTH_069');
  const ym = monthOf(0);

  await test.step('Precondition: a month with data (a staff paid this month)', async () => {
    await app.useCompany(os.COMPANY);
    await addStaff(app, staff, 30000);
    await payViaRun(app, staff, ym);
  });

  await test.step('1. Open Staff Register > Reports > Salary Register', async () => {
    await os.home(app);
    await app.goto('/payroll/reports/salaryregister');
    await app.waitText('Salary Register');
    await app.sleep(3);
  });

  await test.step('2. Choose a month with data', async () => {
    await chooseMonth(app, ym);
    const t = await readTable(app, 'GROSS');
    expect(t.rows.some((r) => r.includes(staff)), 'the month has data (the paid staff is listed)').toBe(true);
  });

  await test.step('3. Click Print', async () => {
    await app.page.evaluate(() => { const w = window as unknown as { __prints: number }; w.__prints = 0; window.print = () => { w.__prints += 1; }; });
    const popup = app.page.context().waitForEvent('page', { timeout: 8000 }).then(() => true, () => false);
    await app.click(button('Print'), { note: 'Print' });
    await app.sleep(3);
    const prints = await app.page.evaluate(() => (window as unknown as { __prints: number }).__prints).catch(() => 0);
    const preview = /print preview/i.test(await windows(app));
    await app.screenshot('TC_COTH_069');
    expect(prints > 0 || (await popup) || preview, 'a print preview of the salary register opens (nothing happening is a defect)').toBe(true);
  });

  await os.home(app);
});
