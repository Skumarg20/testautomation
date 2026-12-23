// TC_COTH_009: Flat salary mode hides Basic, HRA, Allowances and Salary is editable   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (the window is closed without saving).
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// Settings: Staff Register > Settings > salary mode (a payroll setting, not Control Room): the starting mode is read first
// and put back at the end.
// Destructive: no.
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

test('Flat salary mode hides Basic, HRA, Allowances and Salary is editable → salary mode Flat → F2 Add Staff → only Salary shown, accepts 18000 → Esc',
  { tag: ['@TC_COTH_009', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_009', createsData: false });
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

    await test.step('4. Look at the salary area of the form', async () => {
      const shown = async (ctl: string) => app.page.locator(F(ctl)).first().isVisible().catch(() => false);
      const s = { salary: await shown('salary'), basic: await shown('basicSalary'), hra: await shown('hra'), allowances: await shown('allowances') };
      await app.note(`Salary area: ${JSON.stringify(s)}`);
      if (!app.failed) {
        expect(s.salary, 'Salary is shown').toBe(true);
        expect(s.basic, 'Basic is not shown').toBe(false);
        expect(s.hra, 'HRA is not shown').toBe(false);
        expect(s.allowances, 'Allowances is not shown').toBe(false);
      }
    });

    await test.step('5. Click in Salary and type 18000', async () => {
      await app.click(F('salary'), { insideModal: true, note: 'Click in Salary' });
      await app.press('Control+a', { target: F('salary') });
      for (const ch of '18000') await app.press(ch, { target: F('salary'), note: 'Type 18000' });
      await app.assertValue(F('salary'), '18000', { note: 'Salary accepts 18000' });
    });

    await test.step('6. Press Esc to close without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(2);
      if (!app.failed) expect(await addStaffOpen(app), 'the window is closed').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      if (mode !== 'Flat') await setSalaryMode(app, mode);   // put the salary mode back
      await os.home(app);
    });
  }
});
