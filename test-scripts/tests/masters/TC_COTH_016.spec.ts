// TC_COTH_016: Staff import skips bad rows and reports each reason, good rows are saved
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Data: file with rows (1) valid, (2) no name, (3) mobile 8 digits, (4) salary 'abc', (5) same mobile as row 1
//   - Manual steps: F2 -> Import from Excel -> choose the file
//   - KB: add-staff.component.ts importRecords:272-297
//   - Company: QA GST Billing General (any trade; the payroll add-on of the QA companies is not known - if it is missing the
//     screens show 'maximun limit exceeded, kindly add on to proceed' and the test fails there)
// Expected:
//   - Row 1 is saved; rows 2-5 are skipped
//   - Skipped list has 'Row 3: mobile must be 10 digits', 'Row 4: salary is missing or invalid', 'Row 5: mobile <no> already exists'
//   - Rows without EmployeeId get the next EMP-nnn numbers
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

test('Staff import with bad rows → QA GST Billing General → Attendance & Payroll → F2 → Import from Excel → 5-row file → row 1 saved; skipped: "Row 3: mobile must be 10 digits", "Row 4: salary is missing or invalid", "Row 5: mobile … already exists"', { tag: ['@TC_COTH_016', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'Needs the 5-row staff import Excel file (template from "Download import template"); no such file exists in the repo and the Studio library has no upload step (upload is not ported, PORT_NOTES).');
  app.meta({ id: 'TC_COTH_016', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  await attendance(app);
  await app.press('F2');
  await app.waitText('Add Staff');
  await app.clickText('Import from Excel');
  // (file chooser: data/payroll/QA_staff_import.xlsx - to be added)
  await app.waitText('Row 3: mobile must be 10 digits');
  await app.assertText('Row 4: salary is missing or invalid');
  await app.assertText('already exists');
  await app.screenshot('TC_COTH_016');
  await app.cleanup(async () => { await app.press('Escape', { optional: true }); await home(app); });
});
