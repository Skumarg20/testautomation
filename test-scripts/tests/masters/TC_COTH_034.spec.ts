// TC_COTH_034: Approving paid leave beyond the remaining balance asks for confirmation
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: staff with 1 paid leave day left and a 3-day PL request; leave types loaded
//   - Manual steps: select request -> Approve -> No; then Approve -> Yes
//   - KB: approvals-leave.component.ts approve:244-263
//   - Company: QA GST Billing General (any trade; the payroll add-on of the QA companies is not known - if it is missing the
//     screens show 'maximun limit exceeded, kindly add on to proceed' and the test fails there)
// Expected:
//   - Message '<name> has 1 paid leave day(s) left this year, but this request is for 3. Approve anyway?'
//   - No keeps the request pending; Yes approves it
// Sources: backend/knowledge/extra/masters_b.yaml (Payroll: Staff Attendance & Payroll, Approvals & Leave, Payroll Settings, Run Payroll,
//   Salary Register); codekb payroll-module/staff-attendance-leave.md, AddStaffComponent form controls
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

// Payroll screens: backend/knowledge/extra/masters_b.yaml (routes /payroll/*, labels, buttons, messages); Add Staff form controls
// from codekb AddStaffComponent (name, mobileNo, designation, dateOfJoining, payoutType, salaryCycle, salary, basicSalary,
// hra, allowances). No payroll screen has been recorded or run yet: selectors are built from those labels.
async function home(app: App) {
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Net Sale');
  await app.sleep(1);
}

async function attendance(app: App) {
  await app.goto('/payroll/attendance');
  await app.waitText('Attendance');
  await app.sleep(3);
}

const staffRow = (name: string) => `//*[self::tr or @role="row" or contains(@class,"row")][.//*[normalize-space(text())="${name}"]][not(.//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])]`;
const modalField = (ctl: string) => `xpath=//ngb-modal-window//*[@formcontrolname="${ctl}"]`;

// + Add Staff (F2) -> Add Staff modal; flat salary when salary is given, structured when [basic, hra, allowances] are given
async function addStaff(app: App, name: string, mobile: string, salary: string | null, parts: [string, string, string] | null = null) {
  await attendance(app);
  await app.press('F2');
  await app.waitText('Add Staff');
  await app.sleep(2);
  await app.fill(modalField('name'), name, { insideModal: true });
  await app.fill(modalField('mobileNo'), mobile, { insideModal: true });
  await app.fill(modalField('designation'), 'QA Tester', { insideModal: true });
  await app.fill(modalField('dateOfJoining'), '{today}', { insideModal: true, optional: true });
  await app.select(modalField('payoutType'), 'Monthly', { insideModal: true, optional: true });
  if (parts) {
    await app.fill(modalField('basicSalary'), parts[0], { insideModal: true });
    await app.fill(modalField('hra'), parts[1], { insideModal: true });
    await app.fill(modalField('allowances'), parts[2], { insideModal: true });
    await app.press('Tab');
  } else if (salary) {
    await app.fill(modalField('salary'), salary, { insideModal: true });
  }
}

async function saveStaff(app: App, name: string) {
  await app.press('F10');
  await app.sleep(3);
  // Modal closed and the staff is listed
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Add Staff")]');
  await app.fill('#searchText', name, { optional: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=${staffRow(name)}`);
}

// Staff page (ACTION view details) -> Delete -> Yes (staff-edit.component.ts deleteStaff, soft delete)
async function deleteStaff(app: App, name: string, optional = true) {
  await attendance(app);
  await app.fill('#searchText', name, { optional: true });
  await app.sleep(2);
  await app.click(`xpath=(${staffRow(name)})[1]//*[self::button or self::a or self::i][last()]`, { optional });
  await app.sleep(3);
  await app.clickText('Delete', { optional });
  await app.sleep(1.5);
  await app.clickText('Yes', { optional, insideModal: true });
  await app.sleep(3);
}

async function mark(app: App, name: string, status: string) {
  await app.click(`xpath=(${staffRow(name)})[1]//*[self::button or self::label or self::span or self::a][normalize-space(text())="${status}"]`);
  await app.sleep(2);
}

test('Approve PL beyond the balance → QA GST Billing General → staff with 1 PL day left, 3-day PL request → Approvals & Leave → Approve → "has 1 paid leave day(s) left this year, but this request is for 3. Approve anyway?" → No: still pending → Approve → Yes: approved', { tag: ['@TC_COTH_034', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'Needs a staff with exactly 1 paid-leave day left: the paid-leave allowance comes from the leave types on /payroll/settings (Add leave type), whose form is not described in the KB, and a 3-day request needs PL marked on 3 consecutive days through the date navigator. Set that data up once on screen, then enable.');
  app.meta({ id: 'TC_COTH_034', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  await addStaff(app, 'QA-StaffX-{now}', '4{now}1', '10000');
  await saveStaff(app, 'QA-StaffX-{now}');
  // PL on three consecutive days (today and the two days before)
  await mark(app, 'QA-StaffX-{now}', 'PL');
  for (let d = 0; d < 2; d++) {
    await app.click('xpath=//*[self::button or self::a or self::i][contains(@class,"prev") or contains(@title,"Previous") or normalize-space()="‹" or normalize-space()="<"]');
    await app.sleep(2);
    await mark(app, 'QA-StaffX-{now}', 'PL');
  }
  await app.goto('/payroll/approvalsleave');
  await app.waitText('QA-StaffX-{now}');
  await app.clickText('QA-StaffX-{now}');
  await app.clickText('Approve');
  await app.waitText('QA-StaffX-{now} has 1 paid leave day(s) left this year, but this request is for 3. Approve anyway?');
  // No keeps it pending
  await app.clickText('No', { insideModal: true });
  await app.sleep(2);
  await app.assertText('QA-StaffX-{now}');
  // Yes approves it
  await app.clickText('QA-StaffX-{now}');
  await app.clickText('Approve');
  await app.waitText('Approve anyway?');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_COTH_034');
  await app.cleanup(async () => {
    await deleteStaff(app, 'QA-StaffX-{now}');
    await home(app);
  });
});
