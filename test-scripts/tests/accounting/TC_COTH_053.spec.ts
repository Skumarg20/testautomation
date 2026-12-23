// TC_COTH_053: Pay Salary dialog requires Pay via and Payment date   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: two NEW staff QA_Staff_A_COTH_053_<time> (Monthly, Salary 30000) and
// QA_Staff_B_COTH_053_<time> (Monthly, Salary 12000), each with a test mobile, added in Staff Register > Attendance &
// Payroll; both are Unpaid for this month (new staff).
// Data notes: company QA GST Billing General (payroll is common to all trades). No payroll window is recorded in any
// spec: fields are found by caption and buttons by text (backend/knowledge/extra/masters_b.yaml; messages from
// pay-salary.component.ts in the sheet's refs).
// Destructive: adds two staff; nothing is paid (the dialog is closed with Esc).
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

/** Staff Register > Advances & Loans (side-menu search, as masters/TC_CMAS_050 opens a menu item). */
async function advancesPage(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Advances', { insideModal: true, note: 'Menu search: Advances' });
  await app.sleep(2);
  await app.click('xpath=//p[contains(normalize-space(),"Staff Register") and contains(normalize-space(),"Advances")]', { insideModal: true, note: 'Staff Register > Advances & Loans' });
  await app.waitText('Advances');
  await app.sleep(3);
}

/** Fill the open Give Advance / Loan dialog. `staff` is skipped when the dialog has it already. */
async function fillAdvance(app: App, v: { staff?: string; type?: string; amount?: number | string; recover?: string; months?: number | string; payVia?: string }): Promise<void> {
  if (v.staff) await app.select(field('Staff', 'select'), v.staff, { insideModal: true, note: `Staff ${v.staff}` });
  if (v.type) {
    const t = app.page.locator(field('Type', 'select')).first();
    const opt = await t.evaluate((e, want) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((x) => x.toLowerCase().startsWith(String(want).toLowerCase())) || '', v.type).catch(() => '');
    await app.select(field('Type', 'select'), opt || v.type, { insideModal: true, note: `Type ${v.type}` });
  }
  if (v.amount !== undefined) {
    await app.press('Control+a', { target: field('Amount') });
    await app.fill(field('Amount'), v.amount, { insideModal: true, note: `Amount ${v.amount === '' ? '(blank)' : v.amount}` });
  }
  if (v.recover) await app.select(field('Recover over', 'select'), v.recover, { insideModal: true, note: `Recover over ${v.recover}` });
  if (v.months !== undefined) {
    await app.press('Control+a', { target: field('Number of months') });
    await app.fill(field('Number of months'), v.months, { insideModal: true, note: `Number of months ${v.months}` });
  }
  if (v.payVia) {
    const p = app.page.locator(field('Pay via', 'select')).first();
    const opt = await p.evaluate((e, want) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((x) => x.toLowerCase().startsWith(String(want).toLowerCase())) || '', v.payVia).catch(() => '');
    await app.select(field('Pay via', 'select'), opt || v.payVia, { insideModal: true, note: `Pay via ${v.payVia}` });
  }
  await app.sleep(1);
}

/** Advances & Loans > + Give Advance / Loan > the values > F10; the dialog closes. */
async function giveAdvance(app: App, v: { staff: string; type?: string; amount: number; recover: string; months?: number }): Promise<void> {
  await advancesPage(app);
  await app.click(button('Give Advance'), { note: '+ Give Advance / Loan' });
  await app.waitText('Recover over');
  await app.sleep(1.5);
  await fillAdvance(app, { ...v, payVia: 'Cash' });
  await app.press('F10', { note: 'Give & record (F10)' });
  for (let t = 0; t < 20 && /Recover over/.test(await windows(app)); t++) await app.sleep(0.5);
  expect(/Recover over/.test(await windows(app)), 'the advance is recorded (the dialog closed)').toBe(false);
}

/** Attendance & Payroll > the staff (view details): the staff page is open. */
async function staffPage(app: App, name: string): Promise<void> {
  await attendancePage(app);
  await app.click(`${staffRow(name)}//*[normalize-space(text())="${name}"]`, { note: `Open ${name}` });
  await app.waitText('Generate Payslip');
  await app.sleep(3);
}

/** Staff page > Generate Payslip > the month `ym`: the payslip is open. */
async function openPayslip(app: App, name: string, ym: string): Promise<void> {
  await staffPage(app, name);
  await app.click(button('Generate Payslip'), { note: 'Generate Payslip' });
  await app.sleep(2);
  const box = app.page.locator('ngb-modal-window input[type="month"], .modal.show input[type="month"]').first();
  if (await box.count()) { await box.fill(ym); await box.dispatchEvent('change'); }
  await app.click(button('Generate', true), { optional: true, insideModal: true, note: 'Generate' });
  await app.waitText('Net');
  await app.sleep(3);
}
// ---- end of payroll steps

test("Pay Salary dialog requires Pay via and Payment date → new unpaid staff → Run Payroll → Pay Selected (1) → Pay via options Cash (from Daily Cashbook), Bank Transfer, Cheque → cleared Pay via and Payment date → F10 → 'Pay via is required.', 'Payment date is required.' → Esc → still Unpaid",
  { tag: ['@TC_COTH_053', '@p2', '@accounting', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_053', createsData: true });
  const a = os.freshName('QA_Staff_A_COTH_053');
  const b = os.freshName('QA_Staff_B_COTH_053');
  const ym = monthOf(0);
  let said = '';

  await test.step('Precondition: two active QA staff (Salary 30000 and 12000, with a mobile number), Unpaid for the month', async () => {
    await app.useCompany(os.COMPANY);
    await addStaff(app, a, 30000);
    await addStaff(app, b, 12000);
  });

  await test.step('1. Open Staff Register > Run Payroll and choose the month', async () => {
    await runPayroll(app, ym);
    expect(col(await rowCells(app, a), 'STATUS'), `${a} is Unpaid`).toMatch(/^Unpaid/i);
  });

  await test.step('2. Tick one Unpaid staff', async () => {
    await app.click(`${staffRow(a)}//input[@type="checkbox"]`, { note: `Tick ${a}` });
    await app.sleep(1);
  });

  await test.step("3. Click 'Pay Selected (1)'", async () => {
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Pay Selected") and contains(.,"1")]', { note: 'Pay Selected (1)' });
    await app.click(button('Pay Selected'), { note: 'Pay Selected (1)' });
    await app.waitText('Pay via');
    await app.sleep(1.5);
  });

  await test.step("4. In the Pay Salary dialog open 'Pay via' and note the options", async () => {
    const opts = await app.page.locator(field('Pay via', 'select')).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()));
    await app.note(`Pay via options: ${JSON.stringify(opts)}`);
    for (const o of ['Cash (from Daily Cashbook)', 'Bank Transfer', 'Cheque']) expect(opts, `Pay via offers '${o}'`).toContain(o);
  });

  await test.step("5. Clear 'Pay via' and clear 'Payment date'", async () => {
    await app.page.locator(field('Pay via', 'select')).first().evaluate((e) => {
      const s = e as HTMLSelectElement; s.selectedIndex = -1; s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await app.press('Control+a', { target: field('Payment date') });
    await app.press('Delete', { target: field('Payment date'), note: 'Clear Payment date' });
    await app.press('Tab', { target: field('Payment date') });
    await app.sleep(1);
  });

  await test.step('6. Press F10', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 = confirm' });
    await app.sleep(2);
    said = `${await toasts()} ${await windows(app)} ${await app.page.innerText('body').catch(() => '')}`;
  });

  await test.step('7. Read the messages', async () => {
    expect(said, "message 'Pay via is required.'").toMatch(/Pay via is required\./);
    expect(said, "message 'Payment date is required.'").toMatch(/Payment date is required\./);
    expect(await windows(app), 'the dialog stays open').toMatch(/Pay via/);
  });

  await test.step('8. Press Esc', async () => {
    await app.press('Escape', { note: 'Esc closes the dialog' });
    await app.sleep(1.5);
    expect(/Pay via/.test(await windows(app)), 'Esc closes the dialog').toBe(false);
    await runPayroll(app, ym);
    expect(col(await rowCells(app, a), 'STATUS'), "the staff STATUS stays 'Unpaid'").toMatch(/^Unpaid/i);
  });

  await os.home(app);
});
