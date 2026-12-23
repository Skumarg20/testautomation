// TC_COTH_003: Add Staff opens with F2 on Attendance & Payroll; Esc closes it without saving   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: the typed name is QA-Temp-<time> (the sheet's 'QA-Temp', unique per run so an older row cannot hide a save).
// Precondition 'at least one staff exists': when the list is empty the script adds QA-Staff-003-<time> first (deleted at the end).
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// QUESTION (sheet, UNVERIFIED): initial focus on Name (autofocus not confirmed in the code KB) - asserted as the sheet says.
// Destructive: no (only the precondition staff, when one had to be made, is added and deleted again).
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

test("Add Staff opens with F2 on Attendance & Payroll; Esc closes it without saving → F2 → 'Add Staff' with the cursor in Name → type QA-Temp → Esc → closed, staff count unchanged, no QA-Temp row",
  { tag: ['@TC_COTH_003', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_003', createsData: false });
  const temp = os.freshName('QA-Temp');
  const helper = os.freshName('QA-Staff-003');
  let made = false;
  let before = 0;

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await os.home(app);
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendance(app);
      if (await staffCount(app) === 0) {
        // precondition: at least one staff, so the list is not empty
        await openAddStaff(app);
        await fillStaff(app, helper, fresh10());
        await app.press('F10', { note: 'Save the precondition staff' });
        await app.sleep(3);
        made = true;
        await attendance(app);
      }
    });

    await test.step('3. Count the staff rows in the list', async () => {
      before = await staffCount(app);
      await app.note(`Staff rows: ${before}`);
      if (!app.failed) expect(before, 'the staff list is not empty (precondition)').toBeGreaterThan(0);
    });

    await test.step("4. Press F2 (button '+ Add Staff - F2')", async () => {
      await openAddStaff(app);
    });

    await test.step('5. Check the window title and where the cursor is', async () => {
      const title = await app.page.locator('xpath=(//ngb-modal-window//*[contains(@class,"title") or self::h4 or self::h5 or self::h3])[1]').innerText().catch(() => '');
      const focus = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('formcontrolname') || '').catch(() => '');
      await app.note(`Window title '${title.trim()}'; cursor in formcontrolname='${focus}'`);
      if (!app.failed) {
        expect(title, "a modal titled 'Add Staff' opens").toMatch(/Add Staff/i);
        expect(focus, 'the cursor is in the first field (Name)').toBe('name');
      }
    });

    await test.step("6. Type 'QA-Temp' in Name", async () => {
      await app.fill(F('name'), temp, { insideModal: true, note: `Name ${temp}` });
    });

    await test.step('7. Press Esc', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(2);
      if (!app.failed) expect(await addStaffOpen(app), 'Esc closes the modal without saving').toBe(false);
    });

    await test.step('8. Count the staff rows again', async () => {
      await attendance(app);
      const after = await staffCount(app);
      await app.note(`Staff rows after Esc: ${after}`);
      if (!app.failed) expect(after, 'staff count is unchanged').toBe(before);
      const n = await searchStaff(app, temp);
      if (!app.failed) expect(n, `no '${temp}' row exists`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (await addStaffOpen(app)) await app.press('Escape');
      if (made) await deleteStaff(app, helper);
      await os.home(app);
    });
  }
});
