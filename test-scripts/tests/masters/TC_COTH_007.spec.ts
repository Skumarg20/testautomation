// TC_COTH_007: Staff name longer than 100 characters and mobile longer than 10 digits are refused   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a 101-character name starting QA-Staff-007-<time>-; name QA-Staff-Mob-<time> (the sheet's
// QA-Staff-Mob); mobiles from the clock (the sheet's 9876500003 / 98765000041, unique per run). Staff saved by the steps
// (the cut name, the 10-digit QA-Staff-Mob) are deleted at the end.
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// Settings: Staff Register > Settings > salary mode (a payroll setting, not Control Room): the starting mode is read first
// and put back at the end.
// Expected (sheet): the Name box stops at its limit (html maxlength 45 on screen; server allows 100) and a 101-character name
// is never saved; the 11-digit mobile is refused (India mode: exactly 10 digits), the 10-digit mobile saves; no staff with a
// 101-character name or an 11-digit mobile in the list.
// QUESTION (sheet, UNVERIFIED): whether over-length input is cut off or shown with a message. When the Mobile box itself cuts
// the 11th digit, the 11 digits are refused by the box and the F10 of step 7 saves the 10 digits (step 8's expected result).
// Destructive: adds up to two staff, deleted again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';
const F = (ctl: string) => `xpath=(//ngb-modal-window//*[@formcontrolname="${ctl}"])[1]`;
const ADD_STAFF = 'xpath=//ngb-modal-window[contains(.,"Add Staff")]';
const SEARCH = '#searchText';
const staffRow = (name: string) => `//*[self::tr or @role="row" or contains(@class,"row")][not(ancestor::ngb-modal-window)][.//*[normalize-space(text())="${name}"]][not(.//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])]`;

/** Left menu > Staff Register > `child` (the side menu as the live-verified sales/TC_SALE_097 opens Master). */
async function staffMenu(app: App, child: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.click('xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(),"Staff Register")])[1]', { note: 'Side menu: Staff Register' });
  await app.sleep(1.5);
  await app.click(`xpath=(//a[not(contains(@class,"dropdown-toggle"))][@title="${child}" or normalize-space()="${child}"])[1]`, { note: `Staff Register > ${child}` });
  await app.sleep(3);
}

/** Staff Register > Attendance & Payroll (/payroll/attendance). */
async function attendance(app: App): Promise<void> {
  await staffMenu(app, 'Attendance & Payroll');
  if (!app.failed) expect(app.page.url(), 'Attendance & Payroll is /payroll/attendance').toMatch(/\/payroll\/attendance/i);
  await app.waitText('Add Staff');
  await app.sleep(2);
}

/** Staff rows of the Attendance & Payroll list (table rows or grid rows outside windows); -1 when no list is found. */
async function staffCount(app: App): Promise<number> {
  return app.page.evaluate(() => {
    const tr = [...document.querySelectorAll('tbody tr')].filter((r) => !r.closest('ngb-modal-window') && (r as HTMLElement).innerText.trim());
    if (tr.length) return tr.length;
    const rows = new Set([...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window')).map((r) => r.getAttribute('row-index')));
    return rows.size || (document.querySelector('table, .ag-root') ? 0 : -1);
  }).catch(() => -1);
}

async function searchStaff(app: App, text: string): Promise<number> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2);
  return app.page.locator(`xpath=${staffRow(text)}`).count();
}

/** F2 on Attendance & Payroll: the 'Add Staff' window. */
async function openAddStaff(app: App): Promise<void> {
  await app.press('F2', { note: "F2 ('+ Add Staff - F2')" });
  await app.waitText('Add Staff');
  await app.sleep(2);
  await app.assertVisible(ADD_STAFF, { note: "the 'Add Staff' window is open" });
}

const addStaffOpen = async (app: App) => (await app.page.locator(`${ADD_STAFF}`).count()) > 0;

/** Staff Register > Settings: the salary mode now set ('Flat' / 'Structured'). */
async function salaryMode(app: App): Promise<'Flat' | 'Structured'> {
  await app.goto('/payroll/settings');
  await app.waitText('Flat salary');
  await app.sleep(2);
  const structured = await app.page.locator('#structuredSalary').first().isChecked().catch(() => false);
  return structured ? 'Structured' : 'Flat';
}

async function setSalaryMode(app: App, mode: 'Flat' | 'Structured'): Promise<void> {
  await app.goto('/payroll/settings');
  await app.waitText('Flat salary');
  await app.sleep(1.5);
  await app.clickText(`${mode} salary`, { note: `Salary mode ${mode}` });
  await app.sleep(2.5);
}

/** Staff page (ACTION view details) > Delete > Yes (staff-edit.component.ts deleteStaff, soft delete); clean-up only. */
async function deleteStaff(app: App, name: string): Promise<void> {
  await attendance(app);
  await app.fill(SEARCH, name, { optional: true });
  await app.sleep(2);
  await app.click(`xpath=(${staffRow(name)})[1]//*[self::button or self::a or self::i][last()]`, { optional: true, note: `View details of ${name}` });
  await app.sleep(3);
  await app.clickText('Delete', { optional: true });
  await app.sleep(1.5);
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(3);
}

const saidSince = async (app: App, t0: number) => (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
const fresh10 = () => `9${String(Date.now()).slice(-9)}`;

const mobileRows = (mobile: string) => `xpath=//*[not(ancestor::ngb-modal-window)][normalize-space(text())="${mobile}"]`;

/** The box (or its form group) is marked invalid / required by the app. */
async function flagged(app: App, sel: string): Promise<boolean> {
  return app.page.locator(sel).first().evaluate((e) => {
    const x = e as HTMLElement;
    if (/ng-invalid|is-invalid/.test(x.className) || x.getAttribute('aria-invalid') === 'true') return true;
    const g = x.closest('.form-group, .input-group, .col, [class*="col-"], mat-form-field');
    return !!g && !!g.querySelector('.invalid-feedback, .text-danger, .error, .errorMsg, .is-invalid, mat-error');
  }).catch(() => false);
}

test('Staff name longer than 100 characters and mobile longer than 10 digits are refused → name box stops at 45, a 101-character name is never saved → 11-digit mobile refused, 10-digit mobile saves',
  { tag: ['@TC_COTH_007', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_007', createsData: true });
  const stem = os.freshName('QA-Staff-007');
  const longName = `${stem}-`.padEnd(101, 'X');
  const mobName = os.freshName('QA-Staff-Mob');
  const tail = String(Date.now()).slice(-6);
  const mobile1 = `9876${tail}`;            // 10 digits
  const mobile11 = `98765${tail}`;          // 11 digits
  const mobile10 = mobile11.slice(0, 10);
  let mode: 'Flat' | 'Structured' = 'Flat';
  let kept = '';
  let boxMobile = '';

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      mode = await salaryMode(app);
      if (mode !== 'Flat') await setSalaryMode(app, 'Flat');   // precondition: salary mode = Flat
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendance(app);
    });

    await test.step("3. Press F2 (or click '+ Add Staff - F2'); the 'Add Staff' window opens", async () => {
      await openAddStaff(app);
    });

    await test.step('4. Paste a 101-character name in Name and note how many characters stay in the box', async () => {
      await app.fill(F('name'), longName, { insideModal: true, note: `Name of ${longName.length} characters` });
      kept = await app.page.locator(F('name')).first().inputValue().catch(() => '');
      await app.note(`Characters kept in Name: ${kept.length}`);
      if (!app.failed) expect(kept.length, 'the Name box stops at its limit (html maxlength 45)').toBe(45);
    });

    await test.step('5. Fill Mobile 9876500003, Payout type Monthly, Salary 10000 and press F10; note the result', async () => {
      await app.fill(F('mobileNo'), mobile1, { insideModal: true, note: `Mobile ${mobile1}` });
      await app.select(F('payoutType'), 'Monthly', { insideModal: true, note: 'Payout type Monthly' });
      await app.fill(F('salary'), '10000', { insideModal: true, note: 'Salary 10000' });
      await app.press('F10', { note: 'F10' });
      await app.sleep(3);
      await app.note(`After F10: the window is ${await addStaffOpen(app) ? 'still open (not saved)' : 'closed (saved with the name the box kept)'}`);
      if (await addStaffOpen(app)) { await app.press('Escape'); await app.sleep(1.5); }
    });

    await test.step('6. Open Add Staff again: Name QA-Staff-Mob, type 11 digits in Mobile No. (e.g. 98765000041)', async () => {
      await attendance(app);
      await openAddStaff(app);
      await app.fill(F('name'), mobName, { insideModal: true, note: `Name ${mobName}` });
      await app.fill(F('mobileNo'), mobile11, { insideModal: true, note: `Mobile ${mobile11} (11 digits)` });
      await app.select(F('payoutType'), 'Monthly', { insideModal: true, note: 'Payout type Monthly' });
      await app.fill(F('salary'), '10000', { insideModal: true, note: 'Salary 10000' });
      boxMobile = await app.page.locator(F('mobileNo')).first().inputValue().catch(() => '');
      await app.note(`The Mobile box holds '${boxMobile}' (${boxMobile.length} digits)`);
    });

    await test.step('7. Press F10 and note the result', async () => {
      await app.press('F10', { note: 'F10' });
      await app.sleep(3);
      const open = await addStaffOpen(app);
      await app.note(`After F10: the window is ${open ? 'still open' : 'closed'}`);
      if (!app.failed) {
        if (boxMobile.length === 11) expect(open, 'the 11-digit mobile is refused (the window stays open)').toBe(true);
        else expect(boxMobile, 'the box refuses the 11th digit (keeps the first 10)').toBe(mobile10);
      }
    });

    await test.step('8. Change Mobile No. to exactly 10 digits and press F10', async () => {
      if (await addStaffOpen(app)) {
        await app.fill(F('mobileNo'), mobile10, { insideModal: true, note: `Mobile ${mobile10} (10 digits)` });
        await app.press('F10', { note: 'F10' });
        await app.sleep(3);
      }
      if (!app.failed) expect(await addStaffOpen(app), 'the 10-digit mobile saves (the window closes)').toBe(false);
      await attendance(app);
      const saved = await searchStaff(app, mobName);
      if (!app.failed) expect(saved, `${mobName} is in the list`).toBe(1);
      // no staff with a 101-character name or an 11-digit mobile
      const long = await app.page.evaluate((n) => document.body.innerText.includes(n), longName).catch(() => true);
      await app.fill(SEARCH, stem, { note: `Search ${stem}` });
      await app.sleep(2);
      const longListed = await app.page.evaluate((n) => document.body.innerText.includes(n), longName).catch(() => true);
      await app.fill(SEARCH, mobile11, { note: `Search ${mobile11}` });
      await app.sleep(2);
      if (!app.failed) {
        expect(long || longListed, 'no staff with a 101-character name in the list').toBe(false);
        expect(await app.page.locator(mobileRows(mobile11)).count(), 'no staff with an 11-digit mobile in the list').toBe(0);
      }
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      await deleteStaff(app, mobName);
      if (kept) await deleteStaff(app, kept);
      if (mode !== 'Flat') await setSalaryMode(app, mode);   // put the salary mode back
      await os.home(app);
    });
  }
});
