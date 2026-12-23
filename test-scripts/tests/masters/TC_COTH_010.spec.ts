// TC_COTH_010: Negative or 3-decimal HRA in structured salary is refused by the server   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: name QA-Staff-HRA-<time> and mobile 98<time> (the sheet's QA-Staff-HRA / 9876500006, unique per run); nothing
// should be saved (a staff saved by mistake is deleted at the end).
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// Settings: Staff Register > Settings > salary mode (a payroll setting, not Control Room): the starting mode is read first
// and put back at the end.
// Message (sheet; margbookscoreapi AddStaff.cs:75-87): 'Enter non-negative Basic, HRA and Allowances with at most two decimal places.'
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

const MSG = /Enter non-negative Basic, HRA and Allowances with at most two decimal places\.?/i;

/** F10 on the Add Staff window; returns the toasts and window text that came. */
async function f10(app: App): Promise<string> {
  const t0 = await pageNow(app.page);
  await app.press('F10', { note: 'F10' });
  await app.sleep(3);
  const modal = ((await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])) as string[]).join(' ');
  return `${await saidSince(app, t0)} | ${modal.replace(/\s+/g, ' ')}`;
}

test("Negative or 3-decimal HRA in structured salary is refused by the server → salary mode Structured → F2 → Basic 10000, HRA -1, Allowances 0 → F10 refused → HRA 100.555 → F10 refused with 'Enter non-negative Basic, HRA and Allowances with at most two decimal places.' → not in the list",
  { tag: ['@TC_COTH_010', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_010', createsData: false });
  const name = os.freshName('QA-Staff-HRA');
  const mobile = `98${String(Date.now()).slice(-8)}`;
  let mode: 'Flat' | 'Structured' = 'Structured';
  let first = '';

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      mode = await salaryMode(app);
      if (mode !== 'Structured') await setSalaryMode(app, 'Structured');   // precondition: salary mode = Structured
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendance(app);
    });

    await test.step("3. Press F2 (or click '+ Add Staff - F2'); the 'Add Staff' window opens", async () => {
      await openAddStaff(app);
    });

    await test.step('4. Name QA-Staff-HRA, Mobile No. 9876500006, Payout type Monthly', async () => {
      await app.fill(F('name'), name, { insideModal: true, note: `Name ${name}` });
      await app.fill(F('mobileNo'), mobile, { insideModal: true, note: `Mobile No. ${mobile}` });
      await app.select(F('payoutType'), 'Monthly', { insideModal: true, note: 'Payout type Monthly' });
    });

    await test.step('5. Basic 10000, HRA -1, Allowances 0', async () => {
      await app.fill(F('basicSalary'), '10000', { insideModal: true, note: 'Basic 10000' });
      await app.fill(F('hra'), '-1', { insideModal: true, note: 'HRA -1' });
      await app.fill(F('allowances'), '0', { insideModal: true, note: 'Allowances 0' });
      await app.press('Tab');
    });

    await test.step('6. Press F10 and note the message', async () => {
      first = await f10(app);
      await app.note(`After F10 (HRA -1): ${first}`);
      if (!app.failed) {
        expect(first, "refused with 'Enter non-negative Basic, HRA and Allowances with at most two decimal places.'").toMatch(MSG);
        expect(await addStaffOpen(app), 'the modal stays open').toBe(true);
      }
    });

    await test.step('7. Change HRA to 100.555', async () => {
      await app.fill(F('hra'), '100.555', { insideModal: true, note: 'HRA 100.555' });
      await app.press('Tab');
    });

    await test.step('8. Press F10 and note the message', async () => {
      const said = await f10(app);
      await app.note(`After F10 (HRA 100.555): ${said}`);
      if (!app.failed) {
        expect(said, "refused with 'Enter non-negative Basic, HRA and Allowances with at most two decimal places.'").toMatch(MSG);
        expect(await addStaffOpen(app), 'the modal stays open').toBe(true);
      }
      await app.press('Escape', { note: 'Close the window' });
      await app.sleep(1.5);
      await attendance(app);
      const n = await searchStaff(app, name);
      if (!app.failed) expect(n, `${name} is not in the list`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      await deleteStaff(app, name);
      if (mode !== 'Structured') await setSalaryMode(app, mode);   // put the salary mode back
      await os.home(app);
    });
  }
});
