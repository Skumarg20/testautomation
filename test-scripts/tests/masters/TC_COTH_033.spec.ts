// TC_COTH_033: Approve a leave request with a note
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: pending PL request within the staff's paid balance -> the test adds staff QA-StaffL-{now} and marks today PL (saved as Pending)
//   - Manual steps: select request -> 'Add a note (optional)' -> Approve
//   - KB: approvals-leave.component.ts approve:244
//   - Company: QA GST Billing General (any trade; the payroll add-on of the QA companies is not known - if it is missing the
//     screens show 'maximun limit exceeded, kindly add on to proceed' and the test fails there)
// Expected:
//   - Request leaves the pending list; the days stay PL and the leave balance Taken increases, Remaining decreases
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

test('Approve a leave request → QA GST Billing General → add staff, mark today PL → Approvals & Leave → select the request → note "QA approved" → Approve → request gone from pending, staff stays PL, Taken up and Remaining down', { tag: ['@TC_COTH_033', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_033', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  await addStaff(app, 'QA-StaffL-{now}', '5{now}1', '10000');
  await saveStaff(app, 'QA-StaffL-{now}');
  await mark(app, 'QA-StaffL-{now}', 'PL');
  await app.goto('/payroll/approvalsleave');
  await app.waitText('QA-StaffL-{now}');
  await app.sleep(2);
  // Leave balance of the staff before approval (TAKEN / REMAINING row)
  await app.readValue(`xpath=(${staffRow('QA-StaffL-{now}')})[last()]`, 'balBefore', { optional: true });
  await app.clickText('QA-StaffL-{now}');
  await app.fill('#noteText', 'QA approved');
  await app.clickText('Approve');
  await app.sleep(3);
  // Gone from the pending requests
  await app.assertNotVisible('xpath=//*[contains(normalize-space(.),"Pending") or contains(@class,"request")][.//*[normalize-space(text())="QA-StaffL-{now}"]][.//*[contains(normalize-space(),"Approve")]]');
  // Balance row changed (Taken up, Remaining down)
  await app.assertNotVisible(`xpath=(${staffRow('QA-StaffL-{now}')})[last()][normalize-space(.)="{ctx.balBefore}"]`);
  // The day stays PL in attendance
  await attendance(app);
  await app.assertVisible(`xpath=(${staffRow('QA-StaffL-{now}')})[1]//*[normalize-space(text())="PL"][contains(@class,"active") or contains(@class,"selected") or @aria-pressed="true"]`);
  await app.screenshot('TC_COTH_033');
  await app.cleanup(async () => {
    await deleteStaff(app, 'QA-StaffL-{now}');
    await home(app);
  });
});
