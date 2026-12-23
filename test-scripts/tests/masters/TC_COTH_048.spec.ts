// TC_COTH_048: Switching salary mode Flat to Structured changes the Add Staff form at once   (P2; QA Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: staff QA_Staff_B_<ddHHmmss> (the sheet's QA_Staff_B; config/qa_data.json has no
// staff), Monthly, flat Salary 12000, made while the mode is Flat; deleted at the end.
// Setting: the salary mode (Staff Register > Settings, not Control Room) is set Flat first and put back to Flat in step 7
// and in the clean-up.
// QUESTION (sheet ref 4): the radio / Save of the Settings page are UNVERIFIED; the sheet's precondition 'mode is Flat' is
// taken as the value to put back.
// Destructive: changes the company's salary mode (put back to Flat); creates one staff (deleted).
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

test('Switching salary mode Flat to Structured changes the Add Staff form at once',
  { tag: ['@TC_COTH_048', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_048', createsData: true });
  const staff = os.freshName('QA_Staff_B');
  const mobile = `9${String(Date.now()).slice(-9)}`;
  let made = false;
  let structured = false;

  try {
    await test.step(`Precondition: salary mode Flat; ${staff} exists with flat Salary 12000`, async () => {
      await app.useCompany('QA Billing General');
      await salaryMode(app, 'Flat salary');
      await addStaff(app, staff, mobile, '12000');
      made = true;
    });

    await test.step('1-2. Open Staff Register > Settings; switch salary mode from Flat to Structured', async () => {
      structured = true;
      await salaryMode(app, 'Structured salary');
    });

    await test.step('3-4. Open Staff Register > Attendance & Payroll and open QA_Staff_B; click Edit to open \'Edit staff\'', async () => {
      await openStaff(app, staff);
      await app.clickText('Edit', { note: '✎ Edit' });
      await app.waitText('Edit staff');
      await app.sleep(2);
    });

    await test.step('5. Read Basic, HRA, Allowances and Salary', async () => {
      const basic = await app.readValue(modalField('basicSalary'), 'basic');
      const hra = await app.readValue(modalField('hra'), 'hra');
      const allow = await app.readValue(modalField('allowances'), 'allowances');
      const salary = await app.readValue(modalField('salary'), 'salary');
      await app.screenshot('TC_COTH_048');
      if (!app.failed) {
        expect(os.num(basic), 'structured fields: Basic = 12000').toBe(12000);
        expect(hra.trim() === '' || os.num(hra) === 0, `HRA empty or 0 (is ${JSON.stringify(hra)})`).toBe(true);
        expect(allow.trim() === '' || os.num(allow) === 0, `Allowances empty or 0 (is ${JSON.stringify(allow)})`).toBe(true);
        expect(os.num(salary), 'Salary shows 12000 (Basic + HRA + Allowances)').toBe(12000);
      }
      await app.assertDisabled(modalField('salary'), { note: 'Salary is read-only' });
      await app.assertNoText('Unable to load salary settings', { note: "no 'Unable to load salary settings. Reopen this window before saving.'" });
    });

    await test.step('6. Close with Cancel / Esc (do not save)', async () => {
      await app.press('Escape', { note: 'Esc (do not save)' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1);
    });

    await test.step('7. Go back to Staff Register > Settings and switch salary mode back to Flat', async () => {
      await salaryMode(app, 'Flat salary');
      structured = false;
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      if (structured) await salaryMode(app, 'Flat salary');
      if (made) await deleteStaff(app, staff);
      await os.home(app);
    });
  }
});
