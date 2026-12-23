// TC_COTH_001: Staff Register menu lists Attendance & Payroll, Approvals & Leave, Run Payroll, Advances & Loans, Reports, Settings   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a menu check).
// Data notes: company QA Billing General (the sheet's). Payroll screens from backend/knowledge/extra/masters_b.yaml (route
// /payroll/attendance, search #searchText, + Add Staff - F2, Settings radios #flatSalary / #structuredSalary) and the Add
// Staff form controls of AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salary, basicSalary,
// hra, allowances); no payroll screen has been run live yet. If the company has no payroll add-on the screens show
// 'maximun limit exceeded, kindly add on to proceed' and the test fails there.
// QUESTION: the earlier menu crawl (backend/knowledge/masters_admin.yaml) names the fifth child 'Report'; the sheet says
// 'Reports' - the sheet's name is asserted.
// Destructive: no (each Staff Register page is only opened).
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

const CHILDREN = ['Attendance & Payroll', 'Approvals & Leave', 'Run Payroll', 'Advances & Loans', 'Reports', 'Settings'];

/** Visible child entries of the expanded Staff Register menu, in screen order. */
async function children(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const toggle = [...document.querySelectorAll('a.dropdown-toggle')].find((a) => /Staff Register/.test((a as HTMLElement).innerText || ''));
    if (!toggle) return [];
    const href = toggle.getAttribute('href') || '';
    const box = (href.startsWith('#') && document.getElementById(href.slice(1))) || toggle.nextElementSibling || toggle.parentElement;
    if (!box) return [];
    return [...box.querySelectorAll('a')].filter((a) => a !== toggle && (a as HTMLElement).getClientRects().length)
      .map((a) => ((a as HTMLElement).innerText || a.getAttribute('title') || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  }).catch(() => [] as string[]);
}

test('Staff Register menu lists Attendance & Payroll, Approvals & Leave, Run Payroll, Advances & Loans, Reports, Settings → in this order → Attendance & Payroll opens /payroll/attendance with the staff list and date navigator → no menu item shows an error or blank page',
  { tag: ['@TC_COTH_001', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_001', createsData: false });

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(COMPANY);
    await os.home(app);
  });

  await test.step('2-3. Open the left menu; click Staff Register to expand it', async () => {
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    await app.click('xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(),"Staff Register")])[1]', { note: 'Side menu: Staff Register' });
    await app.sleep(1.5);
  });

  await test.step('4. Read the list of child items under Staff Register', async () => {
    const got = await children(app);
    await app.note(`Staff Register children: ${got.join(' | ') || '(none read)'}`);
    if (!app.failed) expect(got, 'Staff Register shows six children, in this order').toEqual(CHILDREN);
  });

  await test.step('5. Click Attendance & Payroll', async () => {
    await app.click('xpath=(//a[not(contains(@class,"dropdown-toggle"))][@title="Attendance & Payroll" or normalize-space()="Attendance & Payroll"])[1]', { note: 'Attendance & Payroll' });
    await app.sleep(3);
    if (!app.failed) expect(app.page.url(), 'Attendance & Payroll opens /payroll/attendance').toMatch(/\/payroll\/attendance/i);
    await app.assertVisible(SEARCH, { note: 'the staff list (Search employee...)' });
    await app.assertVisible('xpath=(//*[self::button or self::a][normalize-space()="Today"])[1]', { note: 'the date navigator (Today)' });
    // no menu item shows an error or blank page
    for (const child of CHILDREN) {
      await staffMenu(app, child);
      const body = ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      const main = await app.page.evaluate(() => {
        const m = [...document.querySelectorAll('router-outlet')].pop()?.nextElementSibling as HTMLElement | null;   // the innermost page
        return ((m?.innerText) || '').replace(/\s+/g, ' ').trim().length;
      }).catch(() => 0);
      await app.note(`${child}: ${app.page.url()} (page text ${main} chars)`);
      if (!app.failed) {
        expect(body, `${child} shows no error`).not.toMatch(/Oops|not authorized|something went wrong|error occurred|maximun limit exceeded/i);
        expect(main, `${child} is not a blank page`).toBeGreaterThan(0);
        expect(app.page.url(), `${child} opens a payroll page`).toMatch(/\/payroll\//i);
      }
    }
    await os.home(app);
  });
});
