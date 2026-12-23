// TC_COTH_002: Company without the payroll add-on cannot use Staff Register screens
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: a company whose plan has no payroll add-on
//   - Open question (case): the no-add-on behaviour (hidden menu vs upgrade popup) and message are not in the KB; masters_b.yaml lists 'maximun limit exceeded, kindly add on to proceed' + redirect to support/managesubscription?id=1 when planecheckAddOnPayroll returns true
//   - Manual steps: Open /payroll/attendance and /payroll/settings by URL
//   - Company: QA GST Billing General (any trade; the payroll add-on of the QA companies is not known - if it is missing the
//     screens show 'maximun limit exceeded, kindly add on to proceed' and the test fails there)
// Expected:
//   - The payroll screen is not usable: user sees the plan/add-on gate (upgrade prompt) instead of staff data
//   - Salary Register (/payroll/reports/salaryregister) has no add-on gate in code - check it is also blocked
// Sources: backend/knowledge/extra/masters_b.yaml (Payroll: Staff Attendance & Payroll, Approvals & Leave, Payroll Settings, Run Payroll,
//   Salary Register); codekb payroll-module/staff-attendance-leave.md, AddStaffComponent form controls; test-scripts/tests/masters/TC_007 (header)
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

test('Payroll without the add-on → company without payroll add-on → open /payroll/attendance and /payroll/settings by URL → add-on gate (no staff data) → /payroll/reports/salaryregister also blocked', { tag: ['@TC_COTH_002', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'Needs a company whose plan has no payroll add-on: whether the QA companies have it is unknown, and the gate text for /payroll/settings and the Salary Register is not in the KB (only the Attendance/Approvals screens show "maximun limit exceeded, kindly add on to proceed").');
  app.meta({ id: 'TC_COTH_002', createsData: false });
  await app.useCompany('QA GST Billing General');
  await home(app);
  await app.goto('/payroll/attendance');
  await app.waitText('maximun limit exceeded, kindly add on to proceed');
  await app.assertNoText('STAFF NAME');
  await app.goto('/payroll/settings');
  await app.sleep(4);
  await app.assertNoText('Structured salary');
  await app.goto('/payroll/reports/salaryregister');
  await app.sleep(4);
  await app.assertNoText('NET PAID');
  await app.screenshot('TC_COTH_002');
  await app.cleanup(async () => { await home(app); });
});
