// TC_COTH_051: Add bonus / incentive increases additions and net payable of that staff   (P1)
// Source: D:\Accounting 18_12.xlsx (manual-QA review 18-Dec-2026: Status 'Not clear', no remark): the case's own steps
// are kept. Rewritten 18-Dec-2026 over the fixme stub (no QA staff existed): the script now makes its own staff with the
// Add Staff helper of TC_COTH_065 (same payroll screens, found by caption / button text).
// Test data the script makes itself: two NEW staff QA_Staff_A_COTH_051_<time> and QA_Staff_B_COTH_051_<time> (Monthly,
// Salary 30000, test mobile), so the bonus of this run is the only change on their rows.
// Company: QA GST Billing General. Run Payroll /payroll/runpayroll, '+ Add bonus / incentive' (run-payroll.component.ts
// openAdjustment, RunPayroll/Save, KB). The adjustment window is not recorded: found by its captions (Amount, Save).
// Destructive: adds two staff and one payroll adjustment of 500; nothing is paid.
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


/** Run totals: the numbers of the row / tiles captioned 'Total' on the Run Payroll page (header -> text). */
async function runTotals(app: App): Promise<string> {
  const t = await app.page.evaluate(() => {
    const rows = [...document.querySelectorAll('tfoot tr, tr, [role=row], .card, .tile')].filter((r) => (r as HTMLElement).getClientRects().length
      && /^\s*(grand\s*)?total/i.test(((r as HTMLElement).innerText || '').trim()));
    return rows.map((r) => ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).join(' || ');
  });
  await app.note(`Run totals: ${t || '(no Total row found)'}`);
  return t;
}
const nums = (s: string) => (s.match(/-?[\d,]+\.?\d*/g) || []).map((x) => Number(x.replace(/,/g, ''))).filter((n) => !Number.isNaN(n));

test("Add bonus / incentive → two new staff → Run Payroll (this month): note GROSS, ADDITIONS, DEDUCTIONS, NET PAYABLE of staff A and the totals → tick staff A only → '+ Add bonus / incentive' → Amount 500 → Save → ADDITIONS +500, NET PAYABLE = GROSS + ADDITIONS - DEDUCTIONS, totals +500, staff B unchanged, no 'could not be saved' message",
  { tag: ['@TC_COTH_051', '@p1', '@accounting', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_051', createsData: true });
  const a = os.freshName('QA_Staff_A_COTH_051');
  const b = os.freshName('QA_Staff_B_COTH_051');
  const ym = monthOf(0);
  let beforeA: Record<string, string> = {};
  let beforeB: Record<string, string> = {};
  let totalsBefore = '';
  let said = '';

  await test.step('Precondition: two staff of this run (QA_Staff_A and another)', async () => {
    await app.useCompany(os.COMPANY);
    await addStaff(app, a, 30000);
    await addStaff(app, b, 30000);
  });

  await test.step('1. Open Staff Register > Run Payroll and choose the month', async () => {
    await runPayroll(app, ym);
    await app.screenshot('TC_COTH_051_run_before');
  });

  await test.step('2. Note GROSS, ADDITIONS, DEDUCTIONS, NET PAYABLE of QA_Staff_A and the run totals', async () => {
    beforeA = await rowCells(app, a);
    beforeB = await rowCells(app, b);
    totalsBefore = await runTotals(app);
    expect(col(beforeA, 'NET'), 'staff A has a NET PAYABLE').not.toBe('');
  });

  await test.step('3. Tick the checkbox of QA_Staff_A only', async () => {
    await app.click(`${staffRow(a)}//input[@type="checkbox"]`, { note: `Tick ${a}` });
    await app.sleep(1);
  });

  await test.step("4-6. Click '+ Add bonus / incentive'; type Amount = 500; click Save", async () => {
    await app.click(button('Add bonus'), { note: '+ Add bonus / incentive' });
    await app.waitText('Amount');
    await app.sleep(1.5);
    await app.screenshot('TC_COTH_051_bonus_window');
    await app.fill(field('Amount'), 500, { insideModal: true, note: 'Amount 500' });
    const toasts = os.watchToasts(app);
    await app.click(button('Save', true), { insideModal: true, note: 'Save' });
    for (let t = 0; t < 20 && !(await toasts()); t++) await app.sleep(0.5);
    await app.sleep(3);
    said = `${await toasts()} ${await windows(app)}`.trim();
    await app.note(`Save bonus: ${said || '(no message)'}`);
  });

  await test.step('7. Read the row of QA_Staff_A and the totals', async () => {
    await app.screenshot('TC_COTH_051_run_after');
    const afterA = await rowCells(app, a);
    const afterB = await rowCells(app, b);
    const totalsAfter = await runTotals(app);
    const n = (c: Record<string, string>, h: string) => os.num(col(c, h));
    expect(said, "no message '... payroll adjustment(s) could not be saved'").not.toMatch(/could not be saved/i);
    expect(n(afterA, 'ADDITION') - n(beforeA, 'ADDITION'), 'ADDITIONS of QA_Staff_A increase by 500').toBe(500);
    expect(n(afterA, 'NET'), 'NET PAYABLE = GROSS + ADDITIONS - DEDUCTIONS').toBe(n(afterA, 'GROSS') + n(afterA, 'ADDITION') - n(afterA, 'DEDUCTION'));
    expect(n(afterA, 'NET') - n(beforeA, 'NET'), 'NET PAYABLE up by 500').toBe(500);
    expect(afterB, 'other rows unchanged').toEqual(beforeB);
    const tb = nums(totalsBefore);
    const ta = nums(totalsAfter);
    expect(ta.length, 'the run totals are shown').toBeGreaterThan(0);
    expect(ta.some((v, i) => Math.round((v - (tb[i] ?? NaN)) * 100) / 100 === 500), `run totals increase by 500 (${totalsBefore} -> ${totalsAfter})`).toBe(true);
  });

  await os.home(app);
});
