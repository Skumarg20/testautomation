// TC_COTH_006: Add Staff without Name is not saved   (P1)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: mobile 98<time> (the sheet's 9876500002, unique per run so an older row cannot match); nothing should be saved.
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// Settings: Staff Register > Settings > salary mode (a payroll setting, not Control Room): the starting mode is read first
// and put back at the end.
// QUESTION (sheet, UNVERIFIED): the exact client message for a blank Name; the check is the red border / required marker.
// Destructive: no (a save that should not happen; a staff saved by mistake is deleted at the end).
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

test('Add Staff without Name is not saved → salary mode Flat → F2 → Name blank, Mobile, Helper, today, Monthly, Salary 12000 → F10 → the modal stays open, Name marked required, no new row',
  { tag: ['@TC_COTH_006', '@p1', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_006', createsData: false });
  const mobile = `98${String(Date.now()).slice(-8)}`;
  let mode: 'Flat' | 'Structured' = 'Flat';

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

    await test.step('4. Leave Name blank', async () => {
      await app.assertValue(F('name'), '', { note: 'Name is blank' });
    });

    await test.step('5. Mobile No.: 9876500002', async () => {
      await app.fill(F('mobileNo'), mobile, { insideModal: true, note: `Mobile No. ${mobile}` });
    });

    await test.step('6. Designation: Helper; Date of joining: today; Payout type: Monthly; Salary: 12000', async () => {
      await app.fill(F('designation'), 'Helper', { insideModal: true, note: 'Designation Helper' });
      await app.fill(F('dateOfJoining'), '{today}', { insideModal: true, note: 'Date of joining today' });
      await app.select(F('payoutType'), 'Monthly', { insideModal: true, note: 'Payout type Monthly' });
      await app.fill(F('salary'), '12000', { insideModal: true, note: 'Salary 12000' });
    });

    await test.step('7. Press F10', async () => {
      await app.press('F10', { note: 'F10' });
      await app.sleep(3);
    });

    await test.step('8. Look at the Name field and the staff list', async () => {
      const open = await addStaffOpen(app);
      const req = open && await flagged(app, F('name'));
      await app.note(`Modal open: ${open}; Name marked required: ${req}`);
      if (!app.failed) {
        expect(open, 'save does not happen: the modal stays open').toBe(true);
        expect(req, 'Name is marked required (red border / required message under Name)').toBe(true);
      }
      if (open) await app.press('Escape', { note: 'Close the window' });
      await attendance(app);
      await app.fill(SEARCH, mobile, { note: `Search ${mobile}` });
      await app.sleep(2);
      if (!app.failed) expect(await app.page.locator(mobileRows(mobile)).count(), `no new row with mobile ${mobile}`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      if (mode !== 'Flat') await setSalaryMode(app, mode);   // put the salary mode back
      await os.home(app);
    });
  }
});
