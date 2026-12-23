// TC_COTH_072: Attendance marked while offline is not lost silently   (P2; QA Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: staff QA_Staff_A_<ddHHmmss> (the sheet's QA_Staff_A), Monthly, Salary 30000, with a
// fresh mobile; deleted at the end (its attendance mark goes with it).
// 'DevTools > Network Offline' is done with app.network('offline') (browser context offline), and back with 'online'.
// The status of the row is read as the text of its selected P/A/HD/PL/WO/OD button (class active / selected / checked):
// UNVERIFIED selectors (sheet ref 1, nothing in the KB on offline saves).
// Expected as the sheet: pass when an offline / failure message was shown, or the status after reload equals the status
// shown before reload; fail (defect) when A was shown offline, after reload it is not A, and no message came.
// Destructive: creates one staff with one attendance mark (deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

// Payroll screens (backend/knowledge/extra/masters_b.yaml; codekb AddStaffComponent form controls): /payroll/attendance
// ('+ Add Staff' F2 modal, #searchText, P/A/HD/PL/WO/OD segmented buttons that save at once), /payroll/settings ('Flat
// salary' / 'Structured salary'), staff page with '✎ Edit' ('Edit staff') and Delete. Patterns as masters/TC_COTH_002/008
// (staffRow, modalField); no payroll screen has run live yet.
const staffRow = (name: string) => `//*[self::tr or @role="row" or contains(@class,"row")][.//*[normalize-space(text())="${name}"]][not(.//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])]`;
const modalField = (ctl: string) => `xpath=//ngb-modal-window//*[@formcontrolname="${ctl}"]`;

async function attendance(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/attendance', { note: 'Staff Register > Attendance & Payroll' });
  await app.waitText('Attendance');
  await app.sleep(3);
}

/** '+ Add Staff' (F2): name, mobile, Monthly, flat Salary; F10; the staff is listed. */
async function addStaff(app: App, name: string, mobile: string, salary: string): Promise<void> {
  await attendance(app);
  await app.press('F2', { note: '+ Add Staff' });
  await app.waitText('Add Staff');
  await app.sleep(2);
  await app.fill(modalField('name'), name, { insideModal: true, note: `Name ${name}` });
  await app.fill(modalField('mobileNo'), mobile, { insideModal: true, note: `Mobile ${mobile}` });
  await app.fill(modalField('designation'), 'QA Tester', { insideModal: true, optional: true });
  await app.select(modalField('payoutType'), 'Monthly', { insideModal: true, optional: true, note: 'Monthly' });
  await app.fill(modalField('salary'), salary, { insideModal: true, note: `Salary ${salary}` });
  await app.press('F10', { note: 'Save' });
  await app.sleep(3);
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Add Staff")]', { note: 'the Add Staff window closed' });
  await app.fill('#searchText', name, { optional: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=${staffRow(name)}`, { note: `${name} is listed` });
}

/** Staff page of `name` (the last control of the row: view details). */
async function openStaff(app: App, name: string): Promise<void> {
  await attendance(app);
  await app.fill('#searchText', name, { optional: true });
  await app.sleep(2);
  await app.click(`xpath=(${staffRow(name)})[1]//*[self::button or self::a or self::i][last()]`, { note: `open ${name}` });
  await app.sleep(3);
}

async function deleteStaff(app: App, name: string): Promise<void> {
  await openStaff(app, name);
  await app.clickText('Delete', { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
}

/** Staff Register > Settings: salary mode (radio by its text). */
async function salaryMode(app: App, mode: 'Flat salary' | 'Structured salary'): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/settings', { note: 'Staff Register > Settings' });
  await app.waitText(mode);
  await app.sleep(2);
  await app.click(`xpath=(//label[normalize-space()="${mode}"] | //*[normalize-space(text())="${mode}"]/preceding::input[@type="radio"][1] | //*[normalize-space(text())="${mode}"])[1]`, { note: mode });
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)] >> visible=true >> nth=0', { optional: true, note: 'Save (when the page has one)' });
  await app.sleep(2);
  const checked = !app.failed && await app.page.locator(`xpath=(//label[normalize-space()="${mode}"]//input[@type="radio"] | //label[normalize-space()="${mode}"]/preceding-sibling::input[@type="radio"][1] | //*[normalize-space(text())="${mode}"]/preceding::input[@type="radio"][1])[1]`).first().isChecked().catch(() => false);
  if (!app.failed) expect(checked, `salary mode is '${mode}'`).toBe(true);
}

const STATUSES = ['P', 'A', 'HD', 'PL', 'WO', 'OD'];

/** The selected status button of the staff row ('' when none is marked). */
async function status(app: App, name: string): Promise<string> {
  if (app.failed) return '';
  const row = app.page.locator(`xpath=(${staffRow(name)})[1]`);
  return row.evaluate((r, list) => {
    const els = [...r.querySelectorAll('button, label, span, a, input')] as HTMLElement[];
    const on = els.find((e) => list.includes((e.innerText || (e as HTMLInputElement).value || '').trim())
      && (/(^|\s)(active|selected|checked|btn-check-on|mat-button-toggle-checked)(\s|$)/i.test(e.className || '')
        || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true'
        || ((e as HTMLInputElement).checked === true)
        || !!(e.previousElementSibling as HTMLInputElement | null)?.checked));
    return on ? (on.innerText || (on as HTMLInputElement).value || '').trim() : '';
  }, STATUSES).catch(() => '');
}

test('Attendance marked while offline is not lost silently',
  { tag: ['@TC_COTH_072', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_072', createsData: true });
  const staff = os.freshName('QA_Staff_A');
  const mobile = `9${String(Date.now()).slice(-9)}`;
  let made = false;
  let offline = false;
  let shown = '';
  let said = '';

  try {
    await test.step(`Precondition: ${staff} (monthly, Salary 30000, with a mobile) exists`, async () => {
      await app.useCompany('QA Billing General');
      await addStaff(app, staff, mobile, '30000');
      made = true;
    });

    await test.step('1. Open Staff Register > Attendance & Payroll for today', async () => {
      await attendance(app);
      await app.fill('#searchText', staff, { optional: true });
      await app.sleep(2);
      await app.assertVisible(`xpath=${staffRow(staff)}`, { note: `${staff} is listed` });
      await app.note(`status before: ${JSON.stringify(await status(app, staff))}`);
    });

    await test.step("2. In DevTools > Network set 'Offline'", async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
    });

    const mark = (await getToasts(app.page).catch(() => [])).length;
    await test.step('3. Mark QA_Staff_A as A (absent)', async () => {
      await app.click(`xpath=(${staffRow(staff)})[1]//*[self::button or self::label or self::span or self::a][normalize-space(text())="A"]`, { note: 'A (absent)' });
      await app.sleep(4);
    });

    await test.step('4. Read any message', async () => {
      shown = await status(app, staff);
      const toasts = (await getToasts(app.page).catch(() => [])).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
        .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | ')).catch(() => '');
      said = `${toasts} | ${wins}`.replace(/^[\s|]+|[\s|]+$/g, '');
      await app.note(`offline: the screen shows ${JSON.stringify(shown)}; messages: ${JSON.stringify(said)}`);
      await app.screenshot('TC_COTH_072_offline');
    });

    await test.step('5. Set the network back to online', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
    });

    await test.step('6. Reload and read the status of QA_Staff_A', async () => {
      await app.reload();
      await app.sleep(4);
      await app.waitText('Attendance');
      await app.fill('#searchText', staff, { optional: true });
      await app.sleep(2);
      await app.assertVisible(`xpath=${staffRow(staff)}`, { note: `${staff} is listed after reload` });
      const after = await status(app, staff);
      await app.note(`after reload the status is ${JSON.stringify(after)}`);
      await app.screenshot('TC_COTH_072_reload');
      const message = /offline|network|internet|fail|error|unable|not saved|try again|connection/i.test(said);
      if (!app.failed) {
        // Expected 1: a failure message was shown (change refused), or after reload the status is what the screen showed
        expect(message || after === shown, `either an offline / failure message (got ${JSON.stringify(said)}) or the reloaded status (${JSON.stringify(after)}) equals the one shown offline (${JSON.stringify(shown)})`).toBe(true);
        // Expected 2: defect if A was shown offline, after reload it is not A, with no message
        expect(shown === 'A' && after !== 'A' && !message, 'A shown offline was lost after reload with no message').toBe(false);
      }
    });
  } finally {
    await app.cleanup(async () => {
      if (offline) await app.network('online');
      if (made) await deleteStaff(app, staff);
      await os.home(app);
    });
  }
});
