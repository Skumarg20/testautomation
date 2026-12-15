// TC_COTH_024: Mark each attendance status P, A, HD, PL, WO, OD for a staff on today's date
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: six staff created by the test (QA-Att<n>-{now})
//   - Manual steps: Attendance & Payroll -> Today -> click a different status for each staff
//   - KB: system-kb/modules/payroll.md 'Mark daily attendance'; masters_b.yaml (each choice saves immediately; PL and OD saved with ApprovalStatus 'Pending')
//   - Company: QA GST Billing General (any trade; the payroll add-on of the QA companies is not known - if it is missing the
//     screens show 'maximun limit exceeded, kindly add on to proceed' and the test fails there)
// Expected:
//   - Each click saves; after reload each staff keeps its status
//   - PL and OD rows show pending approval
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

const STATUSES = ['P', 'A', 'HD', 'PL', 'WO', 'OD'];

test('Mark every attendance status → QA GST Billing General → add six staff → Attendance & Payroll, Today → P, A, HD, PL, WO, OD one per staff → reload → each staff keeps its status; PL and OD pending approval', { tag: ['@TC_COTH_024', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_024', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  for (const [i, s] of STATUSES.entries()) {
    await addStaff(app, `QA-Att${s}-{now}`, `6{now}${i}`, '10000');
    await saveStaff(app, `QA-Att${s}-{now}`);
  }
  await attendance(app);
  await app.clickText('Today', { optional: true });
  await app.sleep(2);
  for (const s of STATUSES) await mark(app, `QA-Att${s}-{now}`, s);
  // Reload: each staff keeps its status (selected / active segment)
  await app.reload();
  await attendance(app);
  for (const s of STATUSES) {
    await app.assertVisible(`xpath=(${staffRow(`QA-Att${s}-{now}`)})[1]//*[self::button or self::label or self::span or self::a][normalize-space(text())="${s}"][contains(@class,"active") or contains(@class,"selected") or @aria-pressed="true"]`);
  }
  // PL and OD wait for approval
  await app.goto('/payroll/approvalsleave');
  await app.sleep(4);
  await app.assertText('QA-AttPL-{now}');
  await app.assertText('QA-AttOD-{now}');
  await app.screenshot('TC_COTH_024');
  await app.cleanup(async () => {
    for (const s of STATUSES) await deleteStaff(app, `QA-Att${s}-{now}`);
    await home(app);
  });
});
