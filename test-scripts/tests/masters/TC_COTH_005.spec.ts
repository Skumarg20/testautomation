// TC_COTH_005: Employee id is auto-suggested as EMP-nnn, one more than the highest existing number   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: the sheet's precondition (EMP-001 and EMP-004, no higher) cannot be arranged in a shared
// company, so the script builds the same situation from what is there: it reads the suggestion EMP-n (highest = n-1), saves a
// staff QA-Staff-005-<time> with Employee id EMP-(n+2) (a gap, like 001 -> 004) and expects EMP-(n+3), zero padded to 3 digits
// (the sheet's rule: highest number + 1). The staff is deleted at the end.
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// TODO live: the Employee id box has no known control name; it is found by its caption 'Employee id'.
// QUESTION: step 6 (optional) needs a company with no staff; no such QA company exists, so the EMP-001 expectation for an
// empty company is not run.
// Destructive: adds one staff, deleted again.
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

/** Fill the open Add Staff window: name, mobile, designation, Monthly; Salary (flat) or Basic (structured). */
async function fillStaff(app: App, name: string, mobile: string, salary = '10000'): Promise<void> {
  await app.fill(F('name'), name, { insideModal: true, note: `Name ${name}` });
  await app.fill(F('mobileNo'), mobile, { insideModal: true, note: `Mobile No. ${mobile}` });
  await app.fill(F('designation'), 'QA Tester', { insideModal: true, note: 'Designation' });
  await app.select(F('payoutType'), 'Monthly', { insideModal: true, note: 'Payout type Monthly' });
  if (await app.page.locator(F('salary')).first().isEditable().catch(() => false)) await app.fill(F('salary'), salary, { insideModal: true, note: `Salary ${salary}` });
  else await app.fill(F('basicSalary'), salary, { insideModal: true, note: `Basic ${salary}` });
}

const EMP = 'xpath=(//ngb-modal-window//*[@formcontrolname="employeeId" or @formcontrolname="employeeid" or @formcontrolname="EmployeeId"]'
  + ' | (//ngb-modal-window//*[contains(translate(normalize-space(text()),"EMPLOYID","employid"),"employee id")]/following::input[1]))[1]';
const empNo = (v: string) => { const m = /^EMP-(\d+)$/.exec(v.trim()); return m ? parseInt(m[1], 10) : NaN; };
const emp = (n: number) => `EMP-${String(n).padStart(3, '0')}`;

test('Employee id is auto-suggested as EMP-nnn, one more than the highest existing number → highest EMP number known → F2 Add Staff → Employee id shows EMP-(highest + 1), zero padded to 3 digits',
  { tag: ['@TC_COTH_005', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_005', createsData: true });
  const staff = os.freshName('QA-Staff-005');
  let highest = NaN;

  try {
    await test.step('Precondition: staff with Employee id up to a known highest EMP number exist (the sheet: EMP-001 and EMP-004)', async () => {
      await app.useCompany(COMPANY);
      await attendance(app);
      await openAddStaff(app);
      const first = await app.page.locator(EMP).first().inputValue().catch(() => '');
      const n = empNo(first);
      await app.note(`Suggested now: '${first}'`);
      if (!app.failed) expect(first, 'an EMP-nnn id is suggested').toMatch(/^EMP-\d{3,}$/);
      await fillStaff(app, staff, fresh10());
      highest = n;
      if (await app.page.locator(EMP).first().isEditable().catch(() => false)) {
        highest = n + 2;   // leave a gap, as EMP-001 -> EMP-004 in the sheet
        await app.fill(EMP, emp(highest), { insideModal: true, note: `Employee id ${emp(highest)}` });
      }
      await app.press('F10', { note: 'Save the staff' });
      await app.sleep(3);
      if (!app.failed) expect(await addStaffOpen(app), `${staff} (${emp(highest)}) is saved`).toBe(false);
    });

    await test.step('1-2. Log in and open the company QA Billing General; from the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendance(app);
    });

    await test.step("3. Press F2 (or click '+ Add Staff - F2'); the 'Add Staff' window opens", async () => {
      await openAddStaff(app);
    });

    await test.step('4. Do not type anything; read the Employee id field', async () => {
      const v = (await app.page.locator(EMP).first().inputValue().catch(() => '')).trim();
      await app.note(`Employee id suggested: '${v}' (highest existing ${emp(highest)})`);
      if (!app.failed) expect(v, `Employee id shows ${emp(highest + 1)} (highest number ${highest} + 1, zero padded to 3 digits)`).toBe(emp(highest + 1));
    });

    await test.step('5. Press Esc to close', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(2);
      if (!app.failed) expect(await addStaffOpen(app), 'the window is closed').toBe(false);
    });

    await test.step('6. (Optional) In a company with no staff, open Add Staff and read Employee id', async () => {
      // QUESTION: no QA company without staff exists; this optional step is not run (see the header).
      await app.note('Optional step not run: no QA company without staff');
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      await deleteStaff(app, staff);
      await os.home(app);
    });
  }
});
