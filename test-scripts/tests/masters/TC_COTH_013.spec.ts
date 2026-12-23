// TC_COTH_013: A failed Add Staff save shows an error to the user   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: the staff name QA_Staff_Fail_COTH_013_<time> (the sheet's QA-Staff-Fail) with a fresh test mobile; it must
// NOT be saved. The sheet's "block the URL in DevTools" is done with Playwright's route: POST requests whose URL contains
// 'addstaff/save' (any case) are aborted (the browser sees status 0) from step 4 to the end.
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). The sheet's code fact: on failure the
// code shows nothing (add-staff.component.ts:353-396) - then this test FAILS on purpose (defect / PO question); the
// expected result is the sheet's 'an error message is shown and the modal stays open with the typed data'.
// QUESTION: the error text is not given by the sheet (UNVERIFIED): any error / failure / retry wording is taken as it.
// Not destructive when it passes; a staff saved by a failing run is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---- payroll steps (local: there is no payroll helper in lib/). Routes, captions, buttons and messages from
// backend/knowledge/extra/masters_b.yaml (Payroll screens: Staff Attendance & Payroll /payroll/attendance, Approvals & Leave
// /payroll/approvalsleave, Payroll Settings /payroll/settings, Staff page /payroll/staffedit/:linkid) and the sheet; the
// Add Staff form control names (name, mobileNo, designation, payoutType, salary) from codekb AddStaffComponent.
// No payroll screen is recorded in any spec yet: fields are found by control name or caption, buttons by their text.
const LAST = '(//ngb-modal-window)[last()]';
/** The button whose text contains `text` (in the open window when `inWindow`). */
const button = (text: string, inWindow = false) =>
  `xpath=(${inWindow ? LAST : ''}//button[contains(normalize-space(.),"${text}")])[1]`;
/** A row (table or grid) of the page that shows `name`. */
const staffRow = (name: string) => `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])[1]`;
/** Yes / No of the confirmation window. */
const YES = `xpath=(${LAST}//button[normalize-space()="Yes" or @id="btnYes"])[1]`;
const NO = `xpath=(${LAST}//button[normalize-space()="No" or @id="btnNo"])[1]`;
/** The search box of Attendance & Payroll ('Search employee...', control searchText). */
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search employee")])[1]';

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible, .modal.show, [role=dialog]:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n').replace(/\s+/g, ' ');
}

/** Text of the whole page (windows included), spaces folded. */
async function bodyText(app: App): Promise<string> {
  return ((await app.page.innerText('body').catch(() => '')) || '').replace(/\s+/g, ' ');
}

/** Staff Register > Attendance & Payroll. */
async function attendancePage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/attendance');
  await app.waitText('Attendance');
  await app.sleep(3);
}

/** Type `text` in the search box of Attendance & Payroll ('' clears it). */
async function searchStaff(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `Search ${text}` : 'Clear the search box' });
  await app.sleep(2);
}

/** Is the staff `name` listed on the page now? */
async function listed(app: App, name: string): Promise<boolean> {
  return (await app.page.locator(staffRow(name)).count().catch(() => 0)) > 0;
}

/** Text of the row / list entry that shows `name` (exactly, else within a longer text; '' when none). */
async function rowText(app: App, name: string): Promise<string> {
  const t = await app.page.evaluate((nm) => {
    const leaves = [...document.querySelectorAll('body *')].filter((e) => (e as HTMLElement).childElementCount === 0
      && (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window') && ((e as HTMLElement).innerText || '').includes(nm));
    const leaf = leaves.find((e) => ((e as HTMLElement).innerText || '').trim() === nm) || leaves[0];
    if (!leaf) return '';
    // the table row / list item, else the smallest block that shows more than the name
    let x: Element | null = leaf.closest('tr, li, [role=row]');
    for (let k = 0, y: Element | null = leaf; !x && y && k < 6; k++, y = y.parentElement) {
      if (y !== leaf && ((y as HTMLElement).innerText || '').trim().length > nm.length + 1) x = y;
    }
    return (((x || leaf) as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }, name).catch(() => '');
  await app.note(`Row of ${name}: ${t || '(none)'}`);
  return t;
}

/** A control of the open Add / Edit staff window by its form control name (codekb AddStaffComponent). */
const staffField = (ctl: string) => `xpath=(${LAST}//*[@formcontrolname="${ctl}"])[1]`;

let mobileNo = 0;
/** A 10-digit test mobile number no other staff of this run has. */
function freshMobile(): string {
  mobileNo += 1;
  return `9${String(Date.now()).slice(-7)}${String(mobileNo % 100).padStart(2, '0')}`;
}

/** + Add Staff - F2: the 'Add Staff' window is open. */
async function openAddStaff(app: App): Promise<void> {
  await app.press('F2', { note: "+ Add Staff - F2" });
  await app.waitText('Add Staff');
  await app.sleep(1.5);
}

type StaffValues = { name?: string; mobile?: string; designation?: string; payout?: string; salary?: number | string };

/** Type the given values in the open Add / Edit staff window. */
async function fillStaff(app: App, v: StaffValues): Promise<void> {
  if (v.name !== undefined) await app.fill(staffField('name'), v.name, { insideModal: true, note: `Name ${v.name}` });
  if (v.mobile !== undefined) await app.fill(staffField('mobileNo'), v.mobile, { insideModal: true, note: `Mobile No. ${v.mobile}` });
  if (v.designation !== undefined) await app.fill(staffField('designation'), v.designation, { insideModal: true, note: `Designation ${v.designation}` });
  if (v.payout) {
    const tag = await app.page.locator(staffField('payoutType')).first().evaluate((e) => e.tagName).catch(() => '');
    if (tag === 'SELECT') await app.select(staffField('payoutType'), v.payout, { insideModal: true, note: `Payout type ${v.payout}` });
    else await app.click(`xpath=(${LAST}//*[self::label or self::button or self::span][normalize-space(.)="${v.payout}"])[1]`, { insideModal: true, note: `Payout type ${v.payout}` });
  }
  if (v.salary !== undefined) {
    await app.press('Control+a', { target: staffField('salary') });
    await app.fill(staffField('salary'), v.salary, { insideModal: true, note: `Salary ${v.salary}` });
  }
}

/** Is the Add / Edit staff window open? */
const staffWindowOpen = async (app: App) =>
  (await app.page.locator(`xpath=${LAST}//*[@formcontrolname="salary" or @formcontrolname="mobileNo"]`).count().catch(() => 0)) > 0;

/** F10 in the open staff window; waits (at most 10 s) for it to close. Returns the toasts it caused. */
async function saveStaffWindow(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let t = 0; t < 20 && !app.failed && (await staffWindowOpen(app)); t++) await app.sleep(0.5);
  return toasts();
}

/** A new staff (Monthly, `salary`, a fresh mobile unless given) added from Attendance & Payroll; returns its mobile. */
async function addStaff(app: App, name: string, salary: number = 10000, more: StaffValues = {}): Promise<string> {
  await attendancePage(app);
  await openAddStaff(app);
  const mobile = more.mobile ?? freshMobile();
  await fillStaff(app, { name, mobile, payout: 'Monthly', salary, ...more });
  await app.note(`Add staff ${name}: ${(await saveStaffWindow(app)) || '(no toast)'}`);
  await attendancePage(app);
  await searchStaff(app, name);
  await app.assertVisible(staffRow(name), { note: `${name} is in Attendance & Payroll` });
  return mobile;
}

/** Attendance & Payroll > 'view details' on the staff's row: the staff page is open. */
async function staffPage(app: App, name: string): Promise<void> {
  await attendancePage(app);
  await searchStaff(app, name);
  await app.click(`xpath=(${staffRow(name).slice(6)}//*[self::a or self::button or self::span][contains(translate(normalize-space(.),"VIEWDETAILS","viewdetails"),"view details")])[1]`,
    { note: `view details of ${name}` });
  await app.waitText('Generate Payslip');
  await app.sleep(3);
}

/** Clean-up: staff page > Delete > Yes (soft delete, staff-edit.component.ts deleteStaff). */
async function deleteStaff(app: App, name: string): Promise<void> {
  await staffPage(app, name);
  await app.click(button('Delete'), { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
}
// ---- end of payroll steps

const SAVE = /addstaff\/save/i;

test('A failed Add Staff save shows an error to the user → AddStaff/Save blocked → F2 → QA-Staff-Fail, Monthly, Salary 10000 → F10 → an error message, the window stays open with the typed data → no staff added',
  { tag: ['@TC_COTH_013', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_013', createsData: true });
  const name = os.freshName('QA_Staff_Fail_COTH_013');
  const mobile = freshMobile();
  let blocked = 0;
  const abort = async (r: import('@playwright/test').Route) => {
    if (r.request().method() !== 'POST') return r.continue();
    blocked += 1;
    await r.abort();
  };
  let said = '';

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendancePage(app);
    });

    await test.step("3. Press F2 (or click '+ Add Staff - F2'); the 'Add Staff' window opens", async () => {
      await openAddStaff(app);
      expect(await staffWindowOpen(app), "the 'Add Staff' window is open").toBe(true);
    });

    await test.step("4. Block the URL containing 'addstaff/save' in DevTools", async () => {
      await app.page.route(SAVE, abort);
    });

    await test.step('5. Fill Name QA-Staff-Fail, Mobile No. 9876500009, Payout type Monthly, Salary 10000', async () => {
      await fillStaff(app, { name, mobile, payout: 'Monthly', salary: 10000 });
    });

    await test.step('6. Press F10', async () => {
      said = await saveStaffWindow(app);
      expect(blocked, 'the AddStaff/Save request was sent and failed').toBeGreaterThan(0);
    });

    await test.step('7. Look at the screen for any message and at the modal', async () => {
      said = `${said} ${await windows(app)}`;
      await app.note(`After the failed save: ${said}`);
      expect(said, 'an error message is shown').toMatch(/error|unable|fail|could not|couldn't|try again|retry|went wrong/i);
      expect(await staffWindowOpen(app), 'the window stays open').toBe(true);
      expect(await app.page.locator(staffField('name')).first().inputValue().catch(() => ''), 'the typed Name is kept').toBe(name);
      expect(await app.page.locator(staffField('mobileNo')).first().inputValue().catch(() => ''), 'the typed Mobile No. is kept').toBe(mobile);
    });
  } finally {
    await app.page.unroute(SAVE, abort).catch(() => undefined);
    await test.step('Expected: No staff QA-Staff-Fail is added', async () => {
      await app.cleanup(async () => {
        await app.press('Escape', { optional: true, note: 'Close the Add Staff window' });
        await app.click(YES, { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
        await attendancePage(app);
        await searchStaff(app, name);
        const added = await listed(app, name);
        if (added) await deleteStaff(app, name);   // only when the blocked save got through
        expect(added, `no staff ${name} is added`).toBe(false);
        await os.home(app);
      });
    });
  }
});
